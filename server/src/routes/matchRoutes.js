import { Router } from 'express';
import { getMatchBalls, listMatches } from '../controllers/matchController.js';

const router = Router();

router.get('/', listMatches);
router.get('/:id/balls', getMatchBalls);

export default router;
