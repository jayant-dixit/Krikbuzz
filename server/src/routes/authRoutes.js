import { Router } from 'express';
import { login, loginSchema, signup, signupSchema } from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);

export default router;
