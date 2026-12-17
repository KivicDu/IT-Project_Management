// /api/tasks — checklist công việc
// Chỉ khai báo đường dẫn + middleware; phần xử lý nằm trong controllers/taskController.js

import { Router } from 'express';
import { couplePlan } from '../middleware/auth.js';
import * as taskController from '../controllers/taskController.js';

const r = Router();
r.use(...couplePlan);

r.get('/', taskController.list);          // GET    /api/tasks?status=&category=&due=&q=
r.post('/', taskController.create);       // POST   /api/tasks
r.put('/:id', taskController.update);     // PUT    /api/tasks/:id
r.delete('/:id', taskController.remove);  // DELETE /api/tasks/:id

export default r;
