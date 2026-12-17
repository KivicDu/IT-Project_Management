// Các phép tổng hợp số liệu dùng chung cho: Dashboard, thống kê RSVP, tổng kết ngân sách,
// thông báo và ngữ cảnh gửi cho AI. Tính bằng SQL (GROUP BY / SUM) để số liệu luôn khớp dữ liệu thật.
import { one, query } from '../config/db.js';

export const DUE_SOON_DAYS = 3; // việc còn <= 3 ngày tới hạn thì nhắc
const pct = (part, total) => (total > 0 ? Math.round((100 * part) / total) : 0);

/** Tiến độ công việc của 1 kế hoạch */
export async function taskStats(planId) {
  const r = await one(
    `SELECT COUNT(*) AS total,
       ISNULL(SUM(CASE WHEN Status = 'done'  THEN 1 ELSE 0 END), 0) AS done,
       ISNULL(SUM(CASE WHEN Status = 'doing' THEN 1 ELSE 0 END), 0) AS doing,
       ISNULL(SUM(CASE WHEN Status = 'todo'  THEN 1 ELSE 0 END), 0) AS todo,
       ISNULL(SUM(CASE WHEN Status <> 'done' AND DueDate < CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END), 0) AS overdue,
       ISNULL(SUM(CASE WHEN Status <> 'done' AND DueDate BETWEEN CAST(GETDATE() AS DATE)
                       AND DATEADD(DAY, @soon, CAST(GETDATE() AS DATE)) THEN 1 ELSE 0 END), 0) AS dueSoon
     FROM Tasks WHERE PlanId = @pid`,
    { pid: planId, soon: DUE_SOON_DAYS },
  );
  return { ...r, progress: pct(r.done, r.total) };
}

/** Thống kê khách mời và RSVP, tổng và theo từng nhóm (Nhà trai / Nhà gái / Bạn bè) */
export async function guestStats(planId) {
  const rows = await query(
    `SELECT GroupName AS [group], COUNT(*) AS total,
       SUM(CASE WHEN Rsvp = 'confirmed' THEN 1 ELSE 0 END) AS confirmed,
       SUM(CASE WHEN Rsvp = 'pending'   THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN Rsvp = 'declined'  THEN 1 ELSE 0 END) AS declined,
       SUM(CASE WHEN Rsvp = 'confirmed' THEN 1 + Companions ELSE 0 END) AS attendees,
       SUM(CASE WHEN Rsvp = 'confirmed' AND TableId IS NULL THEN 1 ELSE 0 END) AS unseated
     FROM Guests WHERE PlanId = @pid GROUP BY GroupName`,
    { pid: planId },
  );
  const keys = ['total', 'confirmed', 'pending', 'declined', 'attendees', 'unseated'];
  const sum = Object.fromEntries(keys.map((k) => [k, rows.reduce((s, r) => s + r[k], 0)]));
  // Luôn trả đủ 3 nhóm theo thứ tự cố định, nhóm chưa có khách thì toàn số 0
  const byGroup = ['Nhà trai', 'Nhà gái', 'Bạn bè'].map(
    (group) => rows.find((r) => r.group === group) ?? { group, ...Object.fromEntries(keys.map((k) => [k, 0])) },
  );
  return { ...sum, responseRate: pct(sum.confirmed + sum.declined, sum.total), byGroup };
}

/**
 * Tổng kết ngân sách: tổng ngân sách, tổng dự toán các danh mục, đã chi, số dư, cảnh báo vượt.
 *   remaining = budget - spent       (âm nghĩa là đã vượt ngân sách)
 *   category.remaining = planned - spent  (chỉ tính khi danh mục đã đặt dự toán > 0)
 */
export async function budgetSummary(planId) {
  const plan = await one('SELECT Budget AS budget FROM Plans WHERE Id = @pid', { pid: planId });
  const cats = await query(
    `SELECT c.Id AS id, c.Name AS name, c.Planned AS planned, ISNULL(SUM(e.Amount), 0) AS spent, COUNT(e.Id) AS expenseCount
     FROM BudgetCategories c LEFT JOIN Expenses e ON e.CategoryId = c.Id
     WHERE c.PlanId = @pid GROUP BY c.Id, c.Name, c.Planned ORDER BY c.Id`,
    { pid: planId },
  );
  const budget = Number(plan?.budget ?? 0);
  const categories = cats.map((c) => {
    const planned = Number(c.planned);
    const spent = Number(c.spent);
    return {
      id: c.id, name: c.name, planned, spent, expenseCount: c.expenseCount,
      remaining: planned > 0 ? planned - spent : null,
      percent: planned > 0 ? pct(spent, planned) : null,
      over: planned > 0 && spent > planned,
    };
  });
  const planned = categories.reduce((s, c) => s + c.planned, 0);
  const spent = categories.reduce((s, c) => s + c.spent, 0);
  return {
    budget, planned, spent,
    remaining: budget - spent,
    unallocated: budget - planned,      // phần ngân sách chưa chia cho danh mục nào
    percentUsed: pct(spent, budget),
    overBudget: spent > budget,          // tổng chi vượt ngân sách
    plannedOverBudget: planned > budget, // tổng dự toán các danh mục lớn hơn ngân sách
    overCategories: categories.filter((c) => c.over).length,
    categories,
  };
}
