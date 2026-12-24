import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { logger } from '../config/logger.js';

const LOCAL_AUDIO_DIR = path.resolve(process.cwd(), 'uploads', 'audio');

/**
 * Upload generated audio to Cloudinary if configured, otherwise store locally
 * and serve via /uploads/audio/<filename>.
 */
export async function storeCommentaryAudio({ base64, mimeType, matchId, ballSeq, language }) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (cloudName && apiKey && apiSecret) {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const publicId = `krikbuzz/${matchId}/ball_${ballSeq}_${language}`;
      const toSign = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto.createHash('sha1').update(toSign).digest('hex');

      const form = new FormData();
      form.append('file', `data:${mimeType};base64,${base64}`);
      form.append('api_key', apiKey);
      form.append('timestamp', String(timestamp));
      form.append('public_id', publicId);
      form.append('signature', signature);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, {
        method: 'POST',
        body: form,
      });
      if (res.ok) {
        const data = await res.json();
        return data.secure_url;
      }
    } catch (err) {
      logger.warn('Cloudinary upload failed; falling back to local audio storage', {
        error: err.message,
      });
    }
  }

  await fs.mkdir(LOCAL_AUDIO_DIR, { recursive: true });
  const ext = mimeType.includes('mpeg') || mimeType.includes('mp3') ? 'mp3' : 'wav';
  const filename = `${matchId}_seq${ballSeq}_${language}.${ext}`;
  const fullPath = path.join(LOCAL_AUDIO_DIR, filename);
  await fs.writeFile(fullPath, Buffer.from(base64, 'base64'));
  return `/uploads/audio/${filename}`;
}
