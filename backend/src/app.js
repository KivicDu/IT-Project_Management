// Cấu hình ứng dụng Express (tách khỏi server.js để file kiểm thử dùng lại được)
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { openapi } from './docs/openapi.js';
import { getPool } from './config/db.js';
import { UPLOAD_DIR } from './middleware/security.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import planRoutes from './routes/plan.js';
import taskRoutes from './routes/tasks.js';
import guestRoutes from './routes/guests.js';
import tableRoutes from './routes/tables.js';
import budgetRoutes from './routes/budget.js';
import vendorRoutes from './routes/vendors.js';
import adminRoutes from './routes/admin.js';
import aiRoutes from './routes/ai.js';
import dashboardRoutes from './routes/dashboard.js';
import notificationRoutes from './routes/notifications.js';

export const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',') }));
app.use(express.json({ limit: '2mb' }));

// Ảnh nhà cung cấp do admin tải lên
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

// Kiểm tra server + kết nối database
app.get('/api/health', async (_req, res) => {
  try {
    await getPool();
    res.json({ ok: true, db: 'connected', ai: process.env.GEMINI_API_KEY ? 'configured' : 'missing GEMINI_API_KEY' });
  } catch (e) {
    res.status(500).json({ ok: false, db: e.message });
  }
});

// Tài liệu API (Swagger UI) — xem và bấm thử: /api/docs ; file cho Postman: /api/docs/openapi.json
app.get('/api/docs/openapi.json', (_req, res) => res.json(openapi));
app.use('/api/docs', helmet({ contentSecurityPolicy: false }), swaggerUi.serve, swaggerUi.setup(openapi, {
  customSiteTitle: 'WedMate API',
  swaggerOptions: { persistAuthorization: true, docExpansion: 'none', tagsSorter: 'alpha' },
}));

app.use('/api', authRoutes); // /auth/*
app.use('/api/users', userRoutes);
app.use('/api/plan', planRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/guests', guestRoutes);
app.use('/api/tables', tableRoutes);
app.use('/api/budget', budgetRoutes);
app.use('/api', vendorRoutes); // /vendor-categories, /vendors*
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);

app.use((_req, res) => res.status(404).json({ message: 'Không tìm thấy API.' }));

// Xử lý lỗi chung: lỗi có status (HttpError) trả nguyên thông điệp, còn lại ghi log và trả 500
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Dữ liệu gửi lên không đúng định dạng JSON.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Dữ liệu gửi lên quá lớn.' });
  if (err.number === 2627 || err.number === 2601) return res.status(409).json({ message: 'Dữ liệu này đã tồn tại.' });
  if (err.number === 547) return res.status(409).json({ message: 'Dữ liệu đang được sử dụng ở nơi khác nên chưa thể thay đổi.' });
  if (err.status) return res.status(err.status).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: 'Lỗi máy chủ, vui lòng thử lại.' });
});
