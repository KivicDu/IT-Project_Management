// /api/users/me — hồ sơ cá nhân và đổi mật khẩu (dùng cho cả Customer và Admin)
// Chỉ khai báo đường dẫn + middleware; phần xử lý nằm trong controllers/userController.js

import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as userController from '../controllers/userController.js';

const r = Router();
r.use(requireAuth);

r.get('/me', userController.getProfile);              // GET    /api/users/me
r.put('/me', userController.updateProfile);           // PUT    /api/users/me
r.put('/me/password', userController.changePassword); // PUT    /api/users/me/password

export default r;
