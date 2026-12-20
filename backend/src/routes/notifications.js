// /api/notifications — thông báo của cặp đôi
// Chỉ khai báo đường dẫn + middleware; phần xử lý nằm trong controllers/notificationController.js

import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as notificationController from '../controllers/notificationController.js';

const r = Router();
r.use(requireAuth, requireRole('couple'));

r.get('/', notificationController.list);                 // GET    /api/notifications
r.patch('/read-all', notificationController.markAllRead); // PATCH  /api/notifications/read-all
r.patch('/:id/read', notificationController.markRead);    // PATCH  /api/notifications/:id/read

export default r;
