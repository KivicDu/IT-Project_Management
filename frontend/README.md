# Frontend – WedMate Web
ReactJS + TypeScript · Tailwind CSS · deploy Vercel
**Chủ trì:** TV3 (Phạm Anh Huy)

## Cấu trúc
```
frontend/
├── public/
├── src/
│   ├── assets/        # ảnh, icon, font
│   ├── components/    # component dùng chung (Button, Modal, Table...) – theo Design System
│   ├── layouts/       # khung layout (Sidebar, Header, Dashboard shell)
│   ├── features/      # MỖI PHÂN HỆ 1 THƯ MỤC: auth, tasks, guests, budget, vendors,
│   │                  #   wedding-plan, dashboard, admin, notifications, ai-chat
│   ├── pages/         # các trang ghép từ features
│   ├── routes/        # định tuyến + route bảo vệ theo role (Customer/Admin)
│   ├── context/       # Auth Context, ...
│   ├── hooks/         # useXxx dùng chung
│   ├── services/      # gọi REST API (axios/fetch) – KHÔNG gọi API trực tiếp trong component
│   ├── types/         # kiểu TypeScript dùng chung
│   └── utils/
└── .env.example
```
## Chạy thử ở máy
Cần Node.js 20 trở lên.
```bash
cd frontend
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run dev               # mở http://localhost:5173
```
- `npm run build`: kiểm tra TypeScript và đóng gói bản chạy thật vào `dist/`.
- Backend chạy ở cổng 5000. Khi chạy local, Vite tự chuyển tiếp `/api` sang backend (xem `vite.config.ts`).

## Dữ liệu mẫu (chưa cần backend)
Mặc định `VITE_USE_MOCK=true`: giao diện chạy với dữ liệu mẫu ngay trong trình duyệt (`src/services/mock/`).
Khi backend sẵn sàng, đặt `VITE_USE_MOCK=false` trong `.env` để gọi API thật.

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Cặp đôi | linh.nguyen@example.com | linh1234 |
| Quản trị viên | admin@wedmate.example | admin123 |
| Tài khoản bị khóa | huy.pham@example.com | huy12345 |

Tài khoản tạo mới ở chế độ dữ liệu mẫu chỉ tồn tại tới khi tải lại trang (dữ liệu mẫu nằm trong bộ nhớ trình duyệt).

API trả theo quy ước `{ success, data, message }`: `src/services/http.ts` tự lấy phần `data`, lỗi lấy `message`.

## Công nghệ
Vite 6 · React 18 · TypeScript 5 · Tailwind CSS 4 (plugin `@tailwindcss/vite`) · React Router 6

## Định tuyến
Mọi đường dẫn khai báo ở `src/routes/paths.ts`, bảng route ở `src/routes/AppRoutes.tsx`.

| Đường dẫn | Màn hình | Vai trò |
|---|---|---|
| `/` | Trang chủ | Khách |
| `/dang-nhap`, `/dang-ky` | Đăng nhập, Đăng ký | Khách |
| `/khoi-tao` | Khởi tạo kế hoạch cưới | Cặp đôi |
| `/app/tong-quan` | Tổng quan | Cặp đôi |
| `/app/cong-viec` | Công việc | Cặp đôi |
| `/app/khach-moi`, `/app/khach-moi/so-do` | Khách mời, Sơ đồ bàn | Cặp đôi |
| `/app/ngan-sach` | Ngân sách | Cặp đôi |
| `/app/nha-cung-cap`, `/app/nha-cung-cap/:id` | Nhà cung cấp | Cặp đôi |
| `/app/tro-ly-ai` | Trợ lý AI | Cặp đôi |
| `/app/ho-so` | Hồ sơ cá nhân | Cặp đôi |
| `/admin/nha-cung-cap`, `/admin/danh-muc`, `/admin/tai-khoan` | Trang quản trị | Admin |

Màn hình chưa làm hiển thị trang tạm, ghi mã task Jira sẽ xây dựng màn hình đó.

## Yêu cầu giao diện
- Toàn bộ **tiếng Việt**, **responsive** desktop + mobile (PF03)
- Theo wireframe/prototype Figma (link ghi trong `docs/03-design/ui-ux/README.md`)
- Chatbot: khung chat tích hợp trang kế hoạch cưới, có Quick Prompts, trạng thái loading/streaming, thông báo lỗi kết nối (WBS 1.13.1.3.x)
- Khi gọi API: luôn xử lý loading + lỗi thân thiện (PF05)
