import { Router } from 'express';
import { getCurrentUser, logout, signin, signup } from './auth.controller.ts';
import { requireAuth } from './auth.middleware.ts';

const router = Router();

router.post('/signup', signup);
router.post('/signin', signin);
router.post('/logout', logout);
router.get('/me', requireAuth, getCurrentUser);

export default router;
