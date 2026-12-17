// /api/guests — khách mời, RSVP, xếp bàn, nhập danh sách
// Chỉ khai báo đường dẫn + middleware; phần xử lý nằm trong controllers/guestController.js

import { Router } from 'express';
import { couplePlan } from '../middleware/auth.js';
import * as guestController from '../controllers/guestController.js';

const r = Router();
r.use(...couplePlan);

r.get('/', guestController.list);                 // GET    /api/guests?q=&group=&rsvp=
r.get('/stats', guestController.stats);           // GET    /api/guests/stats
r.post('/', guestController.create);              // POST   /api/guests
r.post('/import', guestController.importGuests);  // POST   /api/guests/import
r.put('/:id', guestController.update);            // PUT    /api/guests/:id
r.delete('/:id', guestController.remove);         // DELETE /api/guests/:id

export default r;
