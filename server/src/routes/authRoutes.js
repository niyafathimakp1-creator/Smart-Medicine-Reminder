import { Router } from 'express';
import { authLimiter } from '../middleware/rateLimit.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/schemas.js';
import {
  changePassword,
  login,
  logout,
  me,
  register,
  updateProfile,
} from '../controllers/authController.js';

export const authRouter = Router();

authRouter.post('/register', authLimiter, validate(registerSchema), register);
authRouter.post('/login', authLimiter, validate(loginSchema), login);
authRouter.post('/logout', logout);
authRouter.get('/me', requireAuth, me);
authRouter.patch('/me', requireAuth, validate(updateProfileSchema), updateProfile);
authRouter.post('/change-password', requireAuth, authLimiter, validate(changePasswordSchema), changePassword);
