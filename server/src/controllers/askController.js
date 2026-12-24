import { z } from 'zod';
import { AppError } from '../middleware/errorHandler.js';
import { answerMatchQuestion } from '../services/askMatchService.js';

export const askMatchSchema = z.object({
  question: z.string().trim().min(2, 'Question is required').max(300),
});

export async function askMatch(req, res, next) {
  try {
    const { id: matchId } = req.params;
    const { question } = req.body;

    const answer = await answerMatchQuestion(matchId, question);
    if (answer === null) {
      throw new AppError(`Match "${matchId}" not found`, 404);
    }

    res.status(200).json({ answer });
  } catch (err) {
    next(err);
  }
}
