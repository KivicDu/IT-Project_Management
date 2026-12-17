import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/security.js';
import * as authController from '../controllers/authController.js';

const r = Router();

r.post('/auth/register', loginLimiter, authController.register);  // POST   /api/auth/register
r.post('/auth/login', loginLimiter, authController.login);        // POST   /api/auth/login
r.post('/auth/logout', requireAuth, authController.logout);       // POST   /api/auth/logout
r.get('/auth/me', requireAuth, authController.me);                // GET    /api/auth/me

export default r;