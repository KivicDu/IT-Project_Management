// /api/plan — xử lý: kế hoạch cưới (mỗi tài khoản cặp đôi có đúng 1 kế hoạch)
// Controller: nhận req, kiểm tra dữ liệu, gọi database, trả kết quả.

import { one, query, withTransaction } from '../config/db.js';
import { asyncHandler } from '../middleware/auth.js';
import * as v from '../utils/validate.js';

// daysLeft: số ngày đếm ngược tới ngày cưới (âm = đã qua), progress: % công việc đã hoàn thành
export const PLAN_COLS = `Id AS id, Name AS name, BrideName AS brideName, GroomName AS groomName,
  CONVERT(VARCHAR(10), WeddingDate, 23) AS weddingDate, ISNULL(Venue, '') AS venue, Budget AS budget,
  DATEDIFF(DAY, CAST(GETDATE() AS DATE), WeddingDate) AS daysLeft,
  ISNULL((SELECT CAST(ROUND(100.0 * SUM(CASE WHEN t.Status = 'done' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 0) AS INT)
          FROM Tasks t WHERE t.PlanId = Plans.Id), 0) AS progress`;

export const DEFAULT_BUDGET_CATEGORIES = ['Nhà hàng', 'Trang trí', 'Trang phục', 'Khác'];

function parsePlan(b) {
  return {
    name: v.text(b.name, 'tên kế hoạch', { max: 150 }),
    bride: v.text(b.brideName, 'tên cô dâu', { max: 100 }),
    groom: v.text(b.groomName, 'tên chú rể', { max: 100 }),
    date: v.date(b.weddingDate, 'ngày cưới'),
    venue: v.text(b.venue, 'địa điểm', { max: 200, required: false }),
    budget: v.int(b.budget ?? 0, 'ngân sách'),
  };
}

// GET /api/plan  -> Plan (kèm daysLeft, progress) | null
export const getPlan = asyncHandler(async (req, res) => {
  res.json(await one(`SELECT ${PLAN_COLS} FROM Plans WHERE UserId = @uid`, { uid: req.user.id }));
});

// POST /api/plan  -> tạo kế hoạch + 4 danh mục ngân sách mặc định
export const createPlan = asyncHandler(async (req, res) => {
  const p = parsePlan(req.body);
  if (await one('SELECT Id FROM Plans WHERE UserId = @uid', { uid: req.user.id }))
    throw v.conflict('Mỗi tài khoản chỉ có 1 kế hoạch cưới.');
  const id = await withTransaction(async (tx) => {
    const plan = await tx.one(
      `INSERT INTO Plans (UserId, Name, BrideName, GroomName, WeddingDate, Venue, Budget) OUTPUT INSERTED.Id AS id
       VALUES (@uid, @name, @bride, @groom, @date, @venue, @budget)`,
      { uid: req.user.id, ...p },
    );
    for (const name of DEFAULT_BUDGET_CATEGORIES)
      await tx.query('INSERT INTO BudgetCategories (PlanId, Name) VALUES (@pid, @name)', { pid: plan.id, name });
    return plan.id;
  });
  res.status(201).json(await one(`SELECT ${PLAN_COLS} FROM Plans WHERE Id = @id`, { id }));
});

// PUT /api/plan  (gửi 1 phần hoặc toàn bộ field)
export const updatePlan = asyncHandler(async (req, res) => {
  const cur = await one(`SELECT ${PLAN_COLS} FROM Plans WHERE Id = @id`, { id: req.planId });
  const p = parsePlan({ ...cur, ...req.body });
  await query(
    `UPDATE Plans SET Name = @name, BrideName = @bride, GroomName = @groom, WeddingDate = @date, Venue = @venue,
       Budget = @budget, UpdatedAt = SYSDATETIME() WHERE Id = @id`,
    { id: req.planId, ...p },
  );
  res.json(await one(`SELECT ${PLAN_COLS} FROM Plans WHERE Id = @id`, { id: req.planId }));
});
