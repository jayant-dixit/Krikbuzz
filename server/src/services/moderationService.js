import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const BLOCKED_TERMS = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'idiot',
  'moron',
  'stupid',
  'loser',
  'kill yourself',
  'die',
  'scam',
  'spam',
];

export function deterministicModerate(text) {
  const normalized = text.toLowerCase();
  for (const term of BLOCKED_TERMS) {
    const pattern = new RegExp(`\\b${term.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (pattern.test(normalized)) {
      return {
        approved: false,
        provider: 'deterministic-fallback',
        reason: 'Message contains abusive or prohibited language',
      };
    }
  }
  return {
    approved: true,
    provider: 'deterministic-fallback',
    reason: null,
  };
}

/**
 * Moderate chat message using Gemini if configured, with deterministic fallback.
 */
export async function moderateChatMessage(text) {
  if (!env.geminiApiKey) {
    return deterministicModerate(text);
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiTextModel}:generateContent?key=${encodeURIComponent(
      env.geminiApiKey
    )}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Classify if the following cricket fan chat message is abusive, hateful, harassing, or profane. Reply ONLY with JSON: {"abusive": true|false, "reason": "short reason"}. Message: ${JSON.stringify(
                  text
                )}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini HTTP ${response.status}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    if (typeof parsed.abusive === 'boolean') {
      return {
        approved: !parsed.abusive,
        provider: env.geminiTextModel,
        reason: parsed.abusive ? parsed.reason || 'Flagged by AI moderation' : null,
      };
    }
  } catch (err) {
    logger.warn('Gemini moderation failed; using deterministic fallback', {
      error: err.message,
    });
  }

  return deterministicModerate(text);
}
