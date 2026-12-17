// /api/tasks — xử lý: checklist công việc
// Controller: nhận req, kiểm tra dữ liệu, gọi database, trả kết quả.

import { one, query } from '../config/db.js';
import { asyncHandler } from '../middleware/auth.js';
import * as v from '../utils/validate.js';

const TASK_COLS = `Id AS id, Title AS title, Category AS category, CONVERT(VARCHAR(10), DueDate, 23) AS dueDate, Status AS status`;

function parseTask(b) {
  return {
    title: v.text(b.title, 'tên công việc', { max: 200 }),
    category: v.text(b.category || 'Khác', 'danh mục', { max: 50 }),
    dueDate: v.date(b.dueDate, 'hạn chót'),
    status: v.oneOf(b.status || 'todo', v.TASK_STATUS, 'trạng thái'),
  };
}
const getTask = (id) => one(`SELECT ${TASK_COLS} FROM Tasks WHERE Id = @id`, { id });

// Bộ lọc theo hạn: quá hạn / 7 ngày tới / chưa tới hạn (chỉ tính việc chưa xong)
const DUE_FILTERS = {
  overdue: `Status <> 'done' AND DueDate < CAST(GETDATE() AS DATE)`,
  week: `Status <> 'done' AND DueDate BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(DAY, 7, CAST(GETDATE() AS DATE))`,
  upcoming: `Status <> 'done' AND DueDate >= CAST(GETDATE() AS DATE)`,
};

// GET /api/tasks?status=todo|doing|done&category=...&due=overdue|week|upcoming&q=từ khóa
// Không gửi tham số nào thì trả toàn bộ công việc (sắp theo hạn chót).
export const list = asyncHandler(async (req, res) => {
  const f = {
    pid: req.planId,
    status: v.optionalOneOf(req.query.status, v.TASK_STATUS, 'trạng thái'),
    category: v.text(req.query.category, 'danh mục', { max: 50, required: false }),
    due: v.optionalOneOf(req.query.due, Object.keys(DUE_FILTERS), 'bộ lọc hạn chót'),
    q: v.likePattern(req.query.q),
  };
  const where = ['PlanId = @pid'];
  if (f.status) where.push('Status = @status');
  if (f.category) where.push('Category = @category');
  if (f.due) where.push(DUE_FILTERS[f.due]);
  if (f.q) where.push("Title LIKE @q ESCAPE '\\'");
  res.json(await query(`SELECT ${TASK_COLS} FROM Tasks WHERE ${where.join(' AND ')} ORDER BY DueDate, Id`, f));
});

// POST /api/tasks
export const create = asyncHandler(async (req, res) => {
  const t = parseTask(req.body);
  const row = await one(
    `INSERT INTO Tasks (PlanId, Title, Category, DueDate, Status) OUTPUT INSERTED.Id AS id
     VALUES (@pid, @title, @category, @dueDate, @status)`,
    { pid: req.planId, ...t },
  );
  res.status(201).json(await getTask(row.id));
});

// PUT /api/tasks/:id
export const update = asyncHandler(async (req, res) => {
  const id = v.idParam(req.params.id);
  const cur = await one(`SELECT ${TASK_COLS} FROM Tasks WHERE Id = @id AND PlanId = @pid`, { id, pid: req.planId });
  if (!cur) throw v.notFound('Không tìm thấy công việc.');
  const t = parseTask({ ...cur, ...req.body });
  await query('UPDATE Tasks SET Title = @title, Category = @category, DueDate = @dueDate, Status = @status WHERE Id = @id', { id, ...t });
  res.json(await getTask(id));
});

// DELETE /api/tasks/:id
export const remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM Tasks WHERE Id = @id AND PlanId = @pid', { id: v.idParam(req.params.id), pid: req.planId });
  res.status(204).end();
});
