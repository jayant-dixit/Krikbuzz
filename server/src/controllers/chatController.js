import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { redis } from '../config/redis.js';
import { AppError } from '../middleware/errorHandler.js';
import { checkRateLimit } from '../services/rateLimitService.js';
import { moderateChatMessage } from '../services/moderationService.js';
import { getOrSetCache, invalidateCache } from '../services/cacheService.js';

const REACTION_TYPES = ['cheers', 'popcorn', 'poppers', 'heartbreak'];

export const reactionSchema = z.object({
  type: z.enum(REACTION_TYPES),
});

export async function getReactions(req, res, next) {
  try {
    const { id: matchId } = req.params;
    const raw = await redis.hgetall(`reactions:${matchId}`);
    const counts = {};
    for (const key of REACTION_TYPES) {
      counts[key] = Number(raw[key] || 0);
    }
    res.status(200).json({ counts });
  } catch (err) {
    next(err);
  }
}

export async function postReaction(req, res, next) {
  try {
    const { id: matchId } = req.params;
    const { type } = req.body;

    const hashKey = `reactions:${matchId}`;
    await redis.hincrby(hashKey, type, 1);
    const raw = await redis.hgetall(hashKey);
    const counts = {};
    for (const key of REACTION_TYPES) {
      counts[key] = Number(raw[key] || 0);
    }

    const wsHub = req.app.get('wsHub');
    if (wsHub) {
      await wsHub.publishEvent(matchId, {
        type: 'reaction',
        reaction: type,
        counts,
      });
    }

    res.status(201).json({ reaction: type, counts });
  } catch (err) {
    next(err);
  }
}

export const createChatSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty').max(400),
});

export async function listChatMessages(req, res, next) {
  try {
    const { id: matchId } = req.params;
    const formatted = await getOrSetCache(`cache:match:${matchId}:chat`, 5, async () => {
      const messages = await prisma.chatMessage.findMany({
        where: {
          matchId,
          moderationStatus: 'APPROVED',
        },
        include: {
          user: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });

      return messages.reverse().map((m) => ({
        id: m.id,
        matchId: m.matchId,
        userId: m.userId,
        userName: m.user.name,
        text: m.text,
        createdAt: m.createdAt,
      }));
    });

    res.status(200).json({ messages: formatted });
  } catch (err) {
    next(err);
  }
}

export async function postChatMessage(req, res, next) {
  try {
    const { id: matchId } = req.params;
    const { text } = req.body;
    const userId = req.user.id;

    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      throw new AppError(`Match "${matchId}" not found`, 404);
    }

    // Max 5 messages per user per 10 seconds
    const rate = await checkRateLimit(`ratelimit:chat:${userId}`, 5, 10);
    if (!rate.allowed) {
      return res.status(429).json({
        error: 'Rate limit exceeded. Maximum 5 messages per 10 seconds.',
        retryAfterSec: rate.retryAfterSec,
      });
    }

    const moderation = await moderateChatMessage(text);
    if (!moderation.approved) {
      return res.status(422).json({
        error: moderation.reason || 'Message rejected by moderation',
        provider: moderation.provider,
      });
    }

    const saved = await prisma.chatMessage.create({
      data: {
        userId,
        matchId,
        text,
        moderationStatus: 'APPROVED',
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    const payload = {
      id: saved.id,
      matchId: saved.matchId,
      userId: saved.userId,
      userName: saved.user.name,
      text: saved.text,
      createdAt: saved.createdAt,
    };

    await invalidateCache(`cache:match:${matchId}:chat`);

    const wsHub = req.app.get('wsHub');
    if (wsHub) {
      await wsHub.publishEvent(matchId, {
        type: 'chat',
        message: payload,
      });
    }

    return res.status(201).json({ message: payload });
  } catch (err) {
    return next(err);
  }
}
