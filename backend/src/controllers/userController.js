// /api/users/me — xử lý: xem, cập nhật hồ sơ cá nhân và đổi mật khẩu của người đang đăng nhập
// Controller: nhận req, kiểm tra dữ liệu, gọi database, trả kết quả.
// Mọi hàm chỉ thao tác trên req.user.id (lấy từ token), nên không ai sửa được hồ sơ của người khác.

import bcrypt from 'bcryptjs';
import { one, query } from '../config/db.js';
import { asyncHandler } from '../middleware/auth.js';
import { BCRYPT_ROUNDS, getUser, sign } from './authController.js';
import * as v from '../utils/validate.js';

// GET /api/users/me  -> { id, fullName, email, role, status }
export const getProfile = asyncHandler(async (req, res) => {
  res.json(await getUser(req.user.id));
});

// PUT /api/users/me  { fullName, email }  -> hồ sơ sau khi cập nhật
// Không cho đổi Role / Status qua API này: các field đó bị bỏ qua dù client có gửi lên.
export const updateProfile = asyncHandler(async (req, res) => {
  const fullName = v.text(req.body.fullName, 'họ và tên', { max: 100 });
  const email = v.email(req.body.email);
  if (await one('SELECT Id FROM Users WHERE Email = @email AND Id <> @id', { email, id: req.user.id }))
    throw v.conflict('Email này đã được đăng ký.');
  await query('UPDATE Users SET FullName = @fullName, Email = @email WHERE Id = @id', { fullName, email, id: req.user.id });
  res.json(await getUser(req.user.id));
});

// PUT /api/users/me/password  { currentPassword, newPassword }  -> { token }
// Sau khi đổi: mọi token cũ (ở mọi thiết bị) mất hiệu lực; thiết bị đang dùng nhận token mới để không bị đăng xuất.
export const changePassword = asyncHandler(async (req, res) => {
  const row = await one('SELECT PasswordHash FROM Users WHERE Id = @id', { id: req.user.id });
  if (!(await bcrypt.compare(String(req.body.currentPassword || ''), row.PasswordHash)))
    throw v.badRequest('Mật khẩu hiện tại chưa đúng.');
  const next = v.password(req.body.newPassword);
  if (await bcrypt.compare(next, row.PasswordHash)) throw v.badRequest('Mật khẩu mới phải khác mật khẩu hiện tại.');

  // Làm tròn xuống đầu giây: token mới cấp ngay sau đây có iat >= mốc này nên vẫn hợp lệ
  const changedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  await query('UPDATE Users SET PasswordHash = @hash, PasswordChangedAt = @changedAt WHERE Id = @id', {
    hash: await bcrypt.hash(next, BCRYPT_ROUNDS),
    changedAt,
    id: req.user.id,
  });
  res.json({ token: sign(await getUser(req.user.id)) });
});
