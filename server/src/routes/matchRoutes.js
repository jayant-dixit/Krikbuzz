import { Router } from 'express';
import { getMatchBalls, listMatches, simulateNextBall } from '../controllers/matchController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', listMatches);
router.get('/:id/balls', getMatchBalls);
router.post('/:id/simulate', authenticate, requireRole('admin'), simulateNextBall);

export default router;
