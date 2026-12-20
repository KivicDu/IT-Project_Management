// /api/admin/* — cổng quản trị: nhà cung cấp, danh mục dịch vụ, tài khoản.
// Chỉ khai báo đường dẫn + middleware; phần xử lý nằm trong controllers/adminController.js

import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as adminController from '../controllers/adminController.js';

const r = Router();
r.use(requireAuth, requireRole('admin'));

r.get('/vendors', adminController.listVendors);               // GET    /api/admin/vendors
r.post('/vendors', adminController.createVendor);             // POST   /api/admin/vendors
r.put('/vendors/:id', adminController.updateVendor);          // PUT    /api/admin/vendors/:id
r.post('/uploads', adminController.uploadImage);              // POST   /api/admin/uploads
r.post('/categories', adminController.createCategory);        // POST   /api/admin/categories
r.put('/categories/:id', adminController.updateCategory);     // PUT    /api/admin/categories/:id
r.delete('/categories/:id', adminController.removeCategory);  // DELETE /api/admin/categories/:id
r.get('/users', adminController.listUsers);                   // GET    /api/admin/users
r.patch('/users/:id', adminController.setUserStatus);         // PATCH  /api/admin/users/:id

export default r;
