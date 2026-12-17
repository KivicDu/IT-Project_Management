// Giới hạn số lần gọi (chống dò mật khẩu, chống spam AI) và cấu hình tải ảnh lên.
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { HttpError } from '../utils/validate.js';

const isTest = process.env.NODE_ENV === 'test';
const tooMany = (message) => (_req, res) => res.status(429).json({ message });

// Đăng nhập / đăng ký: tối đa 20 lần mỗi 15 phút cho 1 địa chỉ IP
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isTest ? 1000 : 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooMany('Bạn thử quá nhiều lần. Vui lòng đợi 15 phút rồi thử lại.'),
});

// Trợ lý AI: tối đa 20 câu hỏi mỗi phút cho 1 tài khoản (bảo vệ hạn mức Gemini miễn phí)
export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: isTest ? 1000 : 20,
  keyGenerator: (req) => `user-${req.user?.id}`,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooMany('Bạn hỏi hơi nhanh rồi. Đợi một chút rồi hỏi tiếp nhé.'),
});

// ----- Tải ảnh nhà cung cấp -----
export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
const VENDOR_DIR = path.join(UPLOAD_DIR, 'vendors');
fs.mkdirSync(VENDOR_DIR, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

export const vendorImageUpload = multer({
  storage: multer.diskStorage({
    destination: VENDOR_DIR,
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${EXT[file.mimetype]}`),
  }),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    EXT[file.mimetype] ? cb(null, true) : cb(new HttpError(400, 'Chỉ nhận ảnh JPG, PNG hoặc WEBP.')),
}).single('image');
