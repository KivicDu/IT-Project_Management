// /api/notifications — xử lý: thông báo nhắc việc đến hạn / quá hạn, cảnh báo vượt ngân sách
// Controller: nhận req, kiểm tra dữ liệu, gọi database, trả kết quả.

import { query } from '../config/db.js';
import { asyncHandler } from '../middleware/auth.js';
import { syncNotifications, unreadCount } from '../services/notifications.js';
import * as v from '../utils/validate.js';

const NOTI_COLS = `Id AS id, Type AS type, Title AS title, Message AS message, Link AS link,
  IsRead AS isRead, CreatedAt AS createdAt`;

// GET /api/notifications  -> { unread, items: [...] }  (chưa đọc lên trước, tối đa 50)
// Mỗi lần gọi sẽ kiểm tra lại công việc và ngân sách để thêm / gỡ thông báo cho đúng hiện tại.
export const list = asyncHandler(async (req, res) => {
  await syncNotifications(req.user.id);
  const items = await query(
    `SELECT TOP 50 ${NOTI_COLS} FROM Notifications WHERE UserId = @uid ORDER BY IsRead, CreatedAt DESC, Id DESC`,
    { uid: req.user.id },
  );
  res.json({ unread: await unreadCount(req.user.id), items });
});

// PATCH /api/notifications/:id/read  -> { unread }
export const markRead = asyncHandler(async (req, res) => {
  const rows = await query(
    'UPDATE Notifications SET IsRead = 1 OUTPUT INSERTED.Id WHERE Id = @id AND UserId = @uid',
    { id: v.idParam(req.params.id), uid: req.user.id },
  );
  if (!rows.length) throw v.notFound('Không tìm thấy thông báo.');
  res.json({ unread: await unreadCount(req.user.id) });
});

// PATCH /api/notifications/read-all  -> { unread: 0 }
export const markAllRead = asyncHandler(async (req, res) => {
  await query('UPDATE Notifications SET IsRead = 1 WHERE UserId = @uid AND IsRead = 0', { uid: req.user.id });
  res.json({ unread: 0 });
});
