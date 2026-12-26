import { Router } from 'express';
import { getMatchBalls, listMatches, simulateNextBall } from '../controllers/matchController.js';
import {
  createPrediction,
  createPredictionSchema,
  getLeaderboard,
} from '../controllers/predictionController.js';
import {
  createChatSchema,
  getReactions,
  listChatMessages,
  postChatMessage,
  postReaction,
  reactionSchema,
} from '../controllers/chatController.js';
import { askMatch, askMatchSchema } from '../controllers/askController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', listMatches);
router.get('/:id/balls', getMatchBalls);
router.post('/:id/simulate', authenticate, requireRole('admin'), simulateNextBall);

router.post(
  '/:id/predictions',
  authenticate,
  validate(createPredictionSchema),
  createPrediction
);
router.get('/:id/leaderboard', getLeaderboard);

router.get('/:id/chat', listChatMessages);
router.post('/:id/chat', authenticate, validate(createChatSchema), postChatMessage);
router.get('/:id/reactions', getReactions);
router.post('/:id/reactions', validate(reactionSchema), postReaction);
router.post('/:id/ask', validate(askMatchSchema), askMatch);

export default router;
