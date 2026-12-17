// /api/plan — kế hoạch cưới (mỗi tài khoản cặp đôi có đúng 1 kế hoạch)
// Chỉ khai báo đường dẫn + middleware; phần xử lý nằm trong controllers/planController.js

import { Router } from 'express';
import { requireAuth, requirePlan, requireRole } from '../middleware/auth.js';
import * as planController from '../controllers/planController.js';

const r = Router();
r.use(requireAuth, requireRole('couple'));

r.get('/', planController.getPlan);                  // GET    /api/plan
r.post('/', planController.createPlan);              // POST   /api/plan
r.put('/', requirePlan, planController.updatePlan);  // PUT    /api/plan

export default r;
