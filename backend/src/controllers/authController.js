import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { one, query } from '../config/db.js';
import { asyncHandler } from '../middleware/auth.js';
import * as v from '../utils/validate.js';

export const USER_COLS = 'Id AS id, FullName AS fullName, Email AS email, Role AS role, Status AS status';
export const BCRYPT_ROUNDS = 10; // cost factor: 2^10 vòng băm, ~70–100 ms mỗi lần
// Hash giả dùng khi email không tồn tại, để thời gian phản hồi giống hệt trường hợp sai mật khẩu
const DUMMY_HASH = bcrypt.hashSync('wedmate-dummy-password', BCRYPT_ROUNDS);

/** Tạo JWT: payload chứa id, role và jti (mã định danh duy nhất của token, dùng để thu hồi khi đăng xuất) */
export const sign = (u) => jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, {
  expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtid: crypto.randomUUID(),
});
export const getUser = (id) => one(`SELECT ${USER_COLS} FROM Users WHERE Id = @id`, { id });

// POST /api/auth/register  { fullName, email, password }  -> { token, user }
export const register = asyncHandler(async (req, res) => {
  const fullName = v.text(req.body.fullName, 'họ và tên', { max: 100 });
  const email = v.email(req.body.email);
  const password = v.password(req.body.password);
  if (await one('SELECT Id FROM Users WHERE Email = @email', { email })) throw v.conflict('Email này đã được đăng ký.');

  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const created = await one(
    `INSERT INTO Users (FullName, Email, PasswordHash) OUTPUT INSERTED.Id AS id VALUES (@fullName, @email, @hash)`,
    { fullName, email, hash },
  );
  const user = await getUser(created.id);
  res.status(201).json({ token: sign(user), user });
});

// POST /api/auth/login  { email, password, role: 'couple'|'admin' }  -> { token, user }
export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const role = req.body.role === 'admin' ? 'admin' : 'couple';
  const row = await one(`SELECT ${USER_COLS}, PasswordHash FROM Users WHERE Email = @email`, { email });
  // Luôn chạy bcrypt.compare (kể cả khi không có email) và trả cùng một thông báo,
  // để kẻ tấn công không dò được email nào đã đăng ký
  const ok = await bcrypt.compare(String(req.body.password || ''), row?.PasswordHash ?? DUMMY_HASH);
  if (!row || !ok) return res.status(401).json({ message: 'Email hoặc mật khẩu chưa đúng.' });
  if (row.status === 'locked') return res.status(403).json({ message: 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.' });
  if (row.role !== role)
    return res.status(403).json({ message: role === 'admin' ? 'Tài khoản này không phải quản trị viên.' : 'Vui lòng đăng nhập ở cổng Quản trị viên.' });
  const { PasswordHash: _hash, ...user } = row;
  res.json({ token: sign(user), user });
});

// POST /api/auth/logout  -> 204
// JWT không lưu trên server nên muốn "hủy" phải ghi jti của token vào danh sách thu hồi.
// requireAuth sẽ từ chối mọi token có jti nằm trong RevokedTokens.
export const logout = asyncHandler(async (req, res) => {
  const { jti, exp } = req.auth;
  if (jti) {
    await query(
      `IF NOT EXISTS (SELECT 1 FROM RevokedTokens WHERE Jti = @jti)
         INSERT INTO RevokedTokens (Jti, UserId, ExpiresAt) VALUES (@jti, @uid, @expiresAt)`,
      { jti, uid: req.user.id, expiresAt: new Date(exp * 1000) },
    );
  }
  // Dọn các bản ghi đã hết hạn (token hết hạn thì jwt.verify đã tự từ chối, không cần giữ nữa)
  await query('DELETE FROM RevokedTokens WHERE ExpiresAt < SYSDATETIME()');
  res.status(204).end();
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
  res.json(await getUser(req.user.id));
});
