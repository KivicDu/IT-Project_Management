// /api/vendor-categories, /api/vendors — danh bạ nhà cung cấp cho cặp đôi
// Chỉ khai báo đường dẫn + middleware; phần xử lý nằm trong controllers/vendorController.js

import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as vendorController from '../controllers/vendorController.js';

const r = Router(); // router gắn ở /api nên đặt requireAuth trên từng route (không dùng r.use)

r.get('/vendor-categories', requireAuth, vendorController.listCategories);                     // GET    /api/vendor-categories
r.get('/vendors', requireAuth, vendorController.list);                                         // GET    /api/vendors?q=&category=&district=&minPrice=&maxPrice=&saved=1
r.get('/vendors/saved', requireAuth, requireRole('couple'), vendorController.savedIds);        // GET    /api/vendors/saved
r.get('/vendors/:id', requireAuth, vendorController.detail);                                   // GET    /api/vendors/:id
r.post('/vendors/:id/save', requireAuth, requireRole('couple'), vendorController.toggleSave);  // POST   /api/vendors/:id/save

export default r;
