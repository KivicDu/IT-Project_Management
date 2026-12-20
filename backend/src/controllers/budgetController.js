// /api/budget — xử lý: danh mục chi phí và các khoản chi
// Controller: nhận req, kiểm tra dữ liệu, gọi database, trả kết quả.

import { one, query } from '../config/db.js';
import { asyncHandler } from '../middleware/auth.js';
import { budgetSummary } from '../services/stats.js';
import * as v from '../utils/validate.js';

const EXP_COLS = `Id AS id, Name AS name, CategoryId AS categoryId, CONVERT(VARCHAR(10), SpentDate, 23) AS date,
  Amount AS amount, ISNULL(Note, '') AS note`;

/* ---------- Danh mục (mỗi danh mục có dự toán riêng: planned) ---------- */
const BUDGET_CAT_COLS = 'Id AS id, Name AS name, Planned AS planned';

function parseCategory(b) {
  return {
    name: v.text(b.name, 'tên danh mục', { max: 50 }),
    planned: v.int(b.planned ?? 0, 'dự toán'),
  };
}

async function assertUniqueName(planId, name, exceptId = 0) {
  if (await one('SELECT Id FROM BudgetCategories WHERE PlanId = @pid AND Name = @name AND Id <> @id', { pid: planId, name, id: exceptId }))
    throw v.conflict('Danh mục này đã có.');
}

// GET /api/budget/categories  -> [{ id, name, planned }]
export const listCategories = asyncHandler(async (req, res) => {
  res.json(await query(`SELECT ${BUDGET_CAT_COLS} FROM BudgetCategories WHERE PlanId = @pid ORDER BY Id`, { pid: req.planId }));
});

// POST /api/budget/categories  { name, planned? }
export const createCategory = asyncHandler(async (req, res) => {
  const c = parseCategory(req.body);
  await assertUniqueName(req.planId, c.name);
  res.status(201).json(await one(
    `INSERT INTO BudgetCategories (PlanId, Name, Planned) OUTPUT INSERTED.Id AS id, INSERTED.Name AS name, INSERTED.Planned AS planned
     VALUES (@pid, @name, @planned)`,
    { pid: req.planId, ...c },
  ));
});

// PUT /api/budget/categories/:id  { name?, planned? }  — đổi tên hoặc đặt dự toán cho danh mục
export const updateCategory = asyncHandler(async (req, res) => {
  const id = v.idParam(req.params.id);
  const cur = await one(`SELECT ${BUDGET_CAT_COLS} FROM BudgetCategories WHERE Id = @id AND PlanId = @pid`, { id, pid: req.planId });
  if (!cur) throw v.notFound('Không tìm thấy danh mục.');
  const c = parseCategory({ ...cur, ...req.body });
  await assertUniqueName(req.planId, c.name, id);
  await query('UPDATE BudgetCategories SET Name = @name, Planned = @planned WHERE Id = @id', { id, ...c });
  res.json(await one(`SELECT ${BUDGET_CAT_COLS} FROM BudgetCategories WHERE Id = @id`, { id }));
});

// GET /api/budget/summary — tổng ngân sách, dự toán, đã chi, số dư, cảnh báo vượt (tổng và từng danh mục)
export const summary = asyncHandler(async (req, res) => {
  res.json(await budgetSummary(req.planId));
});

// DELETE /api/budget/categories/:id
export const removeCategory = asyncHandler(async (req, res) => {
  const p = { id: v.idParam(req.params.id), pid: req.planId };
  if (!(await one('SELECT Id FROM BudgetCategories WHERE Id = @id AND PlanId = @pid', p))) throw v.notFound('Không tìm thấy danh mục.');
  if (await one('SELECT TOP 1 Id FROM Expenses WHERE CategoryId = @id', p)) throw v.conflict('Danh mục có khoản chi không thể xóa.');
  await query('DELETE FROM BudgetCategories WHERE Id = @id AND PlanId = @pid', p);
  res.status(204).end();
});

/* ---------- Khoản chi ---------- */
async function parseExpense(b, planId) {
  const e = {
    name: v.text(b.name, 'tên khoản chi', { max: 150 }),
    categoryId: v.int(b.categoryId, 'danh mục', { min: 1 }),
    date: v.date(b.date, 'ngày chi'),
    amount: v.int(b.amount, 'số tiền', { min: 1 }),
    note: v.text(b.note, 'ghi chú', { max: 300, required: false }),
  };
  // Danh mục phải thuộc kế hoạch của chính người dùng
  if (!(await one('SELECT Id FROM BudgetCategories WHERE Id = @cid AND PlanId = @pid', { cid: e.categoryId, pid: planId })))
    throw v.badRequest('Danh mục không hợp lệ.');
  return e;
}
const getExpense = (id) => one(`SELECT ${EXP_COLS} FROM Expenses WHERE Id = @id`, { id });

// GET /api/budget/expenses
export const listExpenses = asyncHandler(async (req, res) => {
  res.json(await query(`SELECT ${EXP_COLS} FROM Expenses WHERE PlanId = @pid ORDER BY SpentDate DESC, Id DESC`, { pid: req.planId }));
});

// Khoản chi vẫn được lưu nếu vượt ngân sách; cảnh báo nằm ở /api/budget/summary và trong Thông báo
// POST /api/budget/expenses
export const createExpense = asyncHandler(async (req, res) => {
  const e = await parseExpense(req.body, req.planId);
  const row = await one(
    `INSERT INTO Expenses (PlanId, CategoryId, Name, SpentDate, Amount, Note) OUTPUT INSERTED.Id AS id
     VALUES (@pid, @categoryId, @name, @date, @amount, @note)`,
    { pid: req.planId, ...e },
  );
  res.status(201).json(await getExpense(row.id));
});

// PUT /api/budget/expenses/:id
export const updateExpense = asyncHandler(async (req, res) => {
  const id = v.idParam(req.params.id);
  const cur = await one(`SELECT ${EXP_COLS} FROM Expenses WHERE Id = @id AND PlanId = @pid`, { id, pid: req.planId });
  if (!cur) throw v.notFound('Không tìm thấy khoản chi.');
  const e = await parseExpense({ ...cur, ...req.body }, req.planId);
  await query(
    'UPDATE Expenses SET CategoryId = @categoryId, Name = @name, SpentDate = @date, Amount = @amount, Note = @note WHERE Id = @id',
    { id, ...e },
  );
  res.json(await getExpense(id));
});

// DELETE /api/budget/expenses/:id
export const removeExpense = asyncHandler(async (req, res) => {
  await query('DELETE FROM Expenses WHERE Id = @id AND PlanId = @pid', { id: v.idParam(req.params.id), pid: req.planId });
  res.status(204).end();
});
