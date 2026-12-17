import jwt from 'jsonwebtoken';
import { one } from '../config/db.js';

/** Bọc hàm async để lỗi được chuyển tới middleware xử lý lỗi */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/**
 * Bắt buộc đăng nhập. Gắn req.user = { id, role } và req.auth = payload của JWT.
 * 1. Lấy token từ header "Authorization: Bearer <token>"
 * 2. jwt.verify kiểm tra chữ ký (JWT_SECRET) và hạn dùng (exp)
 * 3. Đọc lại tài khoản từ DB và từ chối ngay nếu: token đã đăng xuất (jti trong RevokedTokens),
 *    token cấp trước lần đổi mật khẩu gần nhất, hoặc tài khoản bị khóa
 * 4. Vai trò dùng để phân quyền lấy từ DB (không tin vào role ghi trong token)
 */
export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Vui lòng đăng nhập.' });
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Phiên đăng nhập đã hết hạn.' });
  }
  const user = await one(
    `SELECT Id, Role, Status, PasswordChangedAt,
       CASE WHEN EXISTS (SELECT 1 FROM RevokedTokens WHERE Jti = @jti) THEN 1 ELSE 0 END AS Revoked
     FROM Users WHERE Id = @id`,
    { id: payload.id, jti: payload.jti ?? '' },
  );
  if (!user || user.Revoked) return res.status(401).json({ message: 'Phiên đăng nhập đã hết hạn.' });
  // Token cấp trước lần đổi mật khẩu gần nhất thì không còn hợp lệ
  if (user.PasswordChangedAt && payload.iat * 1000 < user.PasswordChangedAt.getTime())
    return res.status(401).json({ message: 'Mật khẩu đã được thay đổi. Vui lòng đăng nhập lại.' });
  if (user.Status === 'locked') return res.status(403).json({ message: 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.' });
  req.user = { id: user.Id, role: user.Role };
  req.auth = payload;
  next();
});

/** Phân quyền theo vai trò: requireRole('admin') hoặc requireRole('couple') (Customer). Gọi sau requireAuth. */
export const requireRole = (role) => (req, res, next) =>
  req.user?.role === role ? next() : res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này.' });

/** Lấy kế hoạch của cặp đôi đang đăng nhập -> req.planId (mỗi tài khoản 1 kế hoạch) */
export const requirePlan = asyncHandler(async (req, res, next) => {
  const plan = await one('SELECT Id FROM Plans WHERE UserId = @uid', { uid: req.user.id });
  if (!plan) return res.status(404).json({ message: 'Bạn chưa tạo kế hoạch cưới.' });
  req.planId = plan.Id;
  next();
});

/** Dùng cho các route của cặp đôi: đăng nhập + đúng vai trò + đã có kế hoạch */
export const couplePlan = [requireAuth, requireRole('couple'), requirePlan];
