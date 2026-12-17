// /api/guests — xử lý: khách mời, RSVP, xếp bàn, nhập danh sách
// Controller: nhận req, kiểm tra dữ liệu, gọi database, trả kết quả.

import { one, query, withTransaction } from '../config/db.js';
import { asyncHandler } from '../middleware/auth.js';
import { guestStats } from '../services/stats.js';
import * as v from '../utils/validate.js';

const GUEST_COLS = `Id AS id, FullName AS fullName, ISNULL(Phone, '') AS phone, GroupName AS [group], Companions AS companions,
  Rsvp AS rsvp, TableId AS tableId`;
const MAX_IMPORT = 2000;

function parseGuest(b) {
  return {
    fullName: v.text(b.fullName, 'họ và tên', { max: 100 }),
    phone: v.text(b.phone, 'số điện thoại', { max: 20, required: false }),
    group: v.oneOf(b.group || 'Bạn bè', v.GUEST_GROUPS, 'nhóm khách'),
    companions: v.int(b.companions ?? 0, 'số người đi kèm', { max: 20 }),
    rsvp: v.oneOf(b.rsvp || 'pending', v.RSVP, 'trạng thái RSVP'),
  };
}
const getGuest = (id) => one(`SELECT ${GUEST_COLS} FROM Guests WHERE Id = @id`, { id });
const INSERT_GUEST = `INSERT INTO Guests (PlanId, FullName, Phone, GroupName, Companions, Rsvp) OUTPUT INSERTED.Id AS id
  VALUES (@pid, @fullName, @phone, @group, @companions, @rsvp)`;

// GET /api/guests?q=tên hoặc số điện thoại&group=Nhà trai|Nhà gái|Bạn bè&rsvp=pending|confirmed|declined
export const list = asyncHandler(async (req, res) => {
  const f = {
    pid: req.planId,
    q: v.likePattern(req.query.q),
    group: v.optionalOneOf(req.query.group, v.GUEST_GROUPS, 'nhóm khách'),
    rsvp: v.optionalOneOf(req.query.rsvp, v.RSVP, 'trạng thái RSVP'),
  };
  const where = ['PlanId = @pid'];
  if (f.q) where.push("(FullName LIKE @q ESCAPE '\\' OR Phone LIKE @q ESCAPE '\\')");
  if (f.group) where.push('GroupName = @group');
  if (f.rsvp) where.push('Rsvp = @rsvp');
  res.json(await query(`SELECT ${GUEST_COLS} FROM Guests WHERE ${where.join(' AND ')} ORDER BY Id DESC`, f));
});

// GET /api/guests/stats  -> { total, confirmed, pending, declined, attendees, unseated, responseRate, byGroup: [...] }
export const stats = asyncHandler(async (req, res) => {
  res.json(await guestStats(req.planId));
});

// POST /api/guests
export const create = asyncHandler(async (req, res) => {
  const row = await one(INSERT_GUEST, { pid: req.planId, ...parseGuest(req.body) });
  res.status(201).json(await getGuest(row.id));
});

// POST /api/guests/import  { guests: [{ fullName, phone, group, companions }] }  -> { count, skipped }
// Frontend đọc file Excel/CSV rồi gửi lên dạng JSON. Dòng lỗi được bỏ qua, các dòng còn lại lưu trong 1 transaction.
export const importGuests = asyncHandler(async (req, res) => {
  const rows = Array.isArray(req.body.guests) ? req.body.guests : [];
  if (!rows.length) throw v.badRequest('File không có dữ liệu khách mời.');
  if (rows.length > MAX_IMPORT) throw v.badRequest(`Mỗi lần nhập tối đa ${MAX_IMPORT} khách.`);
  const valid = [];
  for (const row of rows) {
    try { valid.push(parseGuest({ ...row, rsvp: row.rsvp || 'pending' })); } catch { /* bỏ qua dòng lỗi */ }
  }
  if (!valid.length) throw v.badRequest('Không có dòng nào hợp lệ. Cột đầu tiên phải là họ tên khách.');
  await withTransaction(async (tx) => {
    for (const g of valid) await tx.query(INSERT_GUEST, { pid: req.planId, ...g });
  });
  res.status(201).json({ count: valid.length, skipped: rows.length - valid.length });
});

// PUT /api/guests/:id  — sửa thông tin, đổi RSVP, hoặc xếp bàn (gửi { tableId } / { tableId: null })
export const update = asyncHandler(async (req, res) => {
  const id = v.idParam(req.params.id);
  const cur = await one(`SELECT ${GUEST_COLS} FROM Guests WHERE Id = @id AND PlanId = @pid`, { id, pid: req.planId });
  if (!cur) throw v.notFound('Không tìm thấy khách mời.');
  const merged = { ...cur, ...req.body };
  const g = parseGuest(merged);
  let tableId = merged.tableId == null || merged.tableId === '' ? null : v.int(merged.tableId, 'bàn', { min: 1 });

  if (g.rsvp !== 'confirmed') tableId = null; // chỉ khách đã xác nhận mới được xếp bàn
  if (tableId) {
    const table = await one('SELECT Capacity FROM WeddingTables WHERE Id = @tid AND PlanId = @pid', { tid: tableId, pid: req.planId });
    if (!table) throw v.badRequest('Bàn không tồn tại.');
    const used = await one('SELECT ISNULL(SUM(1 + Companions), 0) AS seats FROM Guests WHERE TableId = @tid AND Id <> @id', { tid: tableId, id });
    if (used.seats + 1 + g.companions > table.Capacity) throw v.badRequest('Bàn đã đủ chỗ.');
  }
  await query(
    `UPDATE Guests SET FullName = @fullName, Phone = @phone, GroupName = @group, Companions = @companions, Rsvp = @rsvp,
       TableId = @tableId WHERE Id = @id`,
    { id, ...g, tableId },
  );
  res.json(await getGuest(id));
});

// DELETE /api/guests/:id
export const remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM Guests WHERE Id = @id AND PlanId = @pid', { id: v.idParam(req.params.id), pid: req.planId });
  res.status(204).end();
});
