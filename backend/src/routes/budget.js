// /api/budget — danh mục chi phí và các khoản chi
// Chỉ khai báo đường dẫn + middleware; phần xử lý nằm trong controllers/budgetController.js

import { Router } from 'express';
import { couplePlan } from '../middleware/auth.js';
import * as budgetController from '../controllers/budgetController.js';

const r = Router();
r.use(...couplePlan);

r.get('/summary', budgetController.summary);                   // GET    /api/budget/summary
r.get('/categories', budgetController.listCategories);         // GET    /api/budget/categories
r.post('/categories', budgetController.createCategory);        // POST   /api/budget/categories
r.put('/categories/:id', budgetController.updateCategory);     // PUT    /api/budget/categories/:id
r.delete('/categories/:id', budgetController.removeCategory);  // DELETE /api/budget/categories/:id
r.get('/expenses', budgetController.listExpenses);             // GET    /api/budget/expenses
r.post('/expenses', budgetController.createExpense);           // POST   /api/budget/expenses
r.put('/expenses/:id', budgetController.updateExpense);        // PUT    /api/budget/expenses/:id
r.delete('/expenses/:id', budgetController.removeExpense);     // DELETE /api/budget/expenses/:id

export default r;
