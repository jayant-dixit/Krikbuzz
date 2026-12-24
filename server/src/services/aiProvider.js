import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export function buildFactOnlyFallbackCommentary(ball, language = 'en') {
  const totalBallRuns = ball.runs + ball.extras;
  if (language === 'hi') {
    if (ball.wicket) return `आउट! ${ball.bowler} की गेंद पर ${ball.batter} पवेलियन लौटे।`;
    if (ball.extraType === 'WD') return `${ball.bowler} की वाइड गेंद, 1 अतिरिक्त रन।`;
    if (ball.runs === 6) return `छक्का! ${ball.batter} ने ${ball.bowler} की गेंद को सीमा रेखा के पार भेजा।`;
    if (ball.runs === 4) return `चौका! ${ball.batter} का शानदार शॉट।`;
    return `${ball.bowler} से ${ball.batter}, ${totalBallRuns} रन।`;
  }
  if (language === 'hinglish') {
    if (ball.wicket) return `OUT! ${ball.bowler} ne ${ball.batter} ko out kar diya!`;
    if (ball.extraType === 'WD') return `Wide ball by ${ball.bowler}, 1 extra run.`;
    if (ball.runs === 6) return `SIX! ${ball.batter} ne ${ball.bowler} ko ground ke bahar bheja!`;
    if (ball.runs === 4) return `FOUR! ${ball.batter} ka zabardast boundary shot!`;
    return `${ball.bowler} to ${ball.batter}, ${totalBallRuns} run${totalBallRuns === 1 ? '' : 's'}.`;
  }
  if (ball.wicket) {
    return `OUT! ${ball.bowler} dismisses ${ball.batter} on ball ${ball.overNumber}.${ball.ballNumber}.`;
  }
  if (ball.extraType === 'WD') {
    return `Wide delivery from ${ball.bowler} to ${ball.batter}, ${ball.extras} extra added.`;
  }
  if (ball.extraType === 'NB') {
    return `No-ball by ${ball.bowler}! ${totalBallRuns} runs added to the total.`;
  }
  if (ball.runs === 6) {
    return `MAXIMUM! ${ball.batter} smashes ${ball.bowler} for six!`;
  }
  if (ball.runs === 4) {
    return `FOUR! ${ball.batter} finds the boundary off ${ball.bowler}.`;
  }
  if (ball.runs === 0 && ball.extras === 0) {
    return `Dot ball from ${ball.bowler} to ${ball.batter}.`;
  }
  return `${ball.batter} takes ${totalBallRuns} run${totalBallRuns === 1 ? '' : 's'} off ${ball.bowler}.`;
}

export async function generateBallCommentary({ ball, match, language = 'en' }) {
  if (!env.geminiApiKey) {
    return {
      text: buildFactOnlyFallbackCommentary(ball, language),
      provider: 'deterministic-template',
      model: 'local',
    };
  }

  const langLabel =
    language === 'hi' ? 'Hindi' : language === 'hinglish' ? 'Hinglish' : 'English';

  const prompt = [
    `Generate ONE short, exciting cricket commentary sentence in ${langLabel}.`,
    'STRICT RULE: Use ONLY the facts below. Do NOT invent player stats, strike rates, partnerships, or match history.',
    `Facts: Team=${match.currentInnings === 1 ? match.teamA : match.teamB}, Over=${ball.overNumber}.${ball.ballNumber}, Batter=${ball.batter}, Bowler=${ball.bowler}, Runs=${ball.runs}, Extras=${ball.extras}, ExtraType=${ball.extraType || 'none'}, Wicket=${ball.wicket}.`,
  ].join('\n');

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiTextModel}:generateContent?key=${encodeURIComponent(
      env.geminiApiKey
    )}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 80 },
      }),
    });

    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) throw new Error('Empty Gemini commentary response');

    logger.info('AI commentary generated', {
      feature: 'commentary',
      model: env.geminiTextModel,
      ballSeq: ball.seq,
      language,
    });

    return {
      text,
      provider: 'google-gemini',
      model: env.geminiTextModel,
    };
  } catch (err) {
    logger.warn('Gemini commentary failed; using fact-only fallback', {
      ballSeq: ball.seq,
      error: err.message,
    });
    return {
      text: buildFactOnlyFallbackCommentary(ball, language),
      provider: 'deterministic-fallback',
      model: 'local',
    };
  }
}

export async function generateVoiceAudio({ text, language = 'en' }) {
  if (!env.geminiApiKey) {
    return null;
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiTtsModel}:generateContent?key=${encodeURIComponent(
      env.geminiApiKey
    )}`;
    const voiceName = language === 'hi' ? 'Kore' : 'Puck';

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      }),
    });

    if (!res.ok) throw new Error(`Gemini TTS HTTP ${res.status}`);
    const data = await res.json();
    const inlineData = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inlineData?.data) throw new Error('No audio inlineData returned');

    return {
      base64: inlineData.data,
      mimeType: inlineData.mimeType || 'audio/wav',
      model: env.geminiTtsModel,
    };
  } catch (err) {
    logger.warn('Gemini TTS generation failed', { error: err.message });
    return null;
  }
}

export async function formatGroundedAnswer({ question, facts }) {
  if (!env.geminiApiKey) {
    return null;
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiTextModel}:generateContent?key=${encodeURIComponent(
      env.geminiApiKey
    )}`;

    const prompt = [
      'You are Krikbuzz Live AI Match Assistant.',
      'Answer the user question using ONLY the verified JSON facts below.',
      'If the facts do not contain enough information to answer accurately, respond EXACTLY with:',
      `"I don't have enough match data to answer that question accurately."`,
      `Question: ${question}`,
      `Verified Facts: ${JSON.stringify(facts)}`,
    ].join('\n');

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 160 },
      }),
    });

    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch (err) {
    logger.warn('Gemini Ask-the-Match failed; using deterministic grounded answer', {
      error: err.message,
    });
    return null;
  }
}
