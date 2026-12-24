import { prisma } from '../config/prisma.js';
import { logger } from '../config/logger.js';
import { generateBallCommentary, generateVoiceAudio } from '../services/aiProvider.js';
import { storeCommentaryAudio } from '../services/storageService.js';

/**
 * Asynchronous background worker for AI text + TTS commentary.
 * Never blocks scoreboard or ball persistence.
 * Reuses one generated asset per (matchId, ballSeq, language).
 */
export function enqueueCommentaryJob({ ball, match, wsHub, languages = ['en'] }) {
  setImmediate(async () => {
    for (const language of languages) {
      try {
        const existing = await prisma.commentary.findUnique({
          where: {
            matchId_ballSeq_language: {
              matchId: ball.matchId,
              ballSeq: ball.seq,
              language,
            },
          },
        });

        if (existing) {
          continue;
        }

        const generated = await generateBallCommentary({ ball, match, language });

        let audioUrl = null;
        let status = 'TEXT_ONLY';

        const audio = await generateVoiceAudio({ text: generated.text, language });
        if (audio) {
          audioUrl = await storeCommentaryAudio({
            base64: audio.base64,
            mimeType: audio.mimeType,
            matchId: ball.matchId,
            ballSeq: ball.seq,
            language,
          });
          status = 'READY';
        }

        const saved = await prisma.commentary.upsert({
          where: {
            matchId_ballSeq_language: {
              matchId: ball.matchId,
              ballSeq: ball.seq,
              language,
            },
          },
          update: {},
          create: {
            matchId: ball.matchId,
            ballSeq: ball.seq,
            text: generated.text,
            audioUrl,
            language,
            status,
          },
        });

        if (wsHub) {
          await wsHub.publishEvent(ball.matchId, {
            type: 'commentary_ready',
            ballSeq: ball.seq,
            language,
            text: saved.text,
            audioUrl: saved.audioUrl,
            status: saved.status,
          });
        }
      } catch (err) {
        logger.error('Commentary worker failed', {
          matchId: ball.matchId,
          ballSeq: ball.seq,
          language,
          error: err.message,
        });
      }
    }
  });
}
