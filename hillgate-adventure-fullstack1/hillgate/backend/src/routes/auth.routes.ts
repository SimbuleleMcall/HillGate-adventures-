// ════════════════════════════════════════════════════════
// src/routes/auth.routes.ts
// ════════════════════════════════════════════════════════
import { Router } from 'express';
import {
  register, login, logout, refresh,
  forgotPassword, resetPassword, verifyEmail,
  getProfile, changePassword,
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate }     from '../middleware/validate.middleware';
import {
  registerSchema, loginSchema,
  forgotPasswordSchema, resetPasswordSchema, changePasswordSchema,
} from '../dto/schemas';

const router = Router();

router.post('/register',        validate(registerSchema),       register);
router.post('/login',           validate(loginSchema),          login);
router.post('/logout',          authenticate,                   logout);
router.post('/refresh',                                         refresh);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password',  validate(resetPasswordSchema),  resetPassword);
router.get ('/verify/:token',                                   verifyEmail);
router.get ('/me',              authenticate,                   getProfile);
router.post('/change-password', authenticate, validate(changePasswordSchema), changePassword);

export default router;
