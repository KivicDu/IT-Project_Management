// Dữ liệu mẫu (giống Figma) — dùng khi VITE_USE_MOCK=true để chạy giao diện khi backend chưa xong.
import type { Plan, Task, User } from '../../types';

export const users: (User & { password: string })[] = [
  { id: 1, fullName: 'Nguyễn Thảo Linh', email: 'linh.nguyen@example.com', role: 'couple', status: 'active', password: 'linh1234' },
  { id: 2, fullName: 'Trần Hoàng Minh', email: 'minh.tran@example.com', role: 'couple', status: 'active', password: 'minh1234' },
  { id: 4, fullName: 'Phạm Gia Huy', email: 'huy.pham@example.com', role: 'couple', status: 'locked', password: 'huy12345' },
  { id: 5, fullName: 'WedMate Admin', email: 'admin@wedmate.example', role: 'admin', status: 'active', password: 'admin123' },
];

// Kế hoạch cưới theo từng tài khoản (mỗi tài khoản tối đa 1 kế hoạch)
export const plans: Record<number, Plan> = {
  1: {
    id: 1,
    name: 'Đám cưới Linh & Minh',
    brideName: 'Nguyễn Thảo Linh',
    groomName: 'Trần Hoàng Minh',
    weddingDate: '2027-02-20',
    venue: 'The Adora Center, TP. Hồ Chí Minh',
    budget: 300_000_000,
  },
};

const taskSeeds: [string, string, string, Task['status']][] = [
  ['Chốt thực đơn tiệc cưới', 'Nhà hàng', '2026-11-28', 'doing'],
  ['Gửi thiệp mời đợt 1', 'Khách mời', '2026-11-30', 'todo'],
  ['Thử váy cưới lần 2', 'Trang phục', '2026-12-02', 'todo'],
  ['Xác nhận concept trang trí', 'Trang trí', '2026-12-04', 'doing'],
  ['Đặt lịch makeup cô dâu', 'Làm đẹp', '2026-12-06', 'doing'],
  ['Lên kịch bản lễ thành hôn', 'Nghi lễ', '2026-12-10', 'todo'],
  ['Chụp ảnh cưới ngoại cảnh', 'Chụp ảnh', '2026-11-20', 'done'],
  ['Đặt cọc nhà hàng', 'Nhà hàng', '2026-11-15', 'done'],
  ['Chọn ban nhạc tiệc', 'Âm thanh', '2026-12-12', 'doing'],
  ['Đặt hoa cầm tay', 'Trang trí', '2026-12-15', 'doing'],
  ['Mua nhẫn cưới', 'Trang phục', '2026-12-18', 'doing'],
  ['In thiệp cưới', 'Khách mời', '2026-12-20', 'doing'],
  ['Đặt xe hoa', 'Khác', '2027-01-05', 'todo'],
];
// Công việc của kế hoạch mẫu (planId = 1)
export const tasks: (Task & { planId: number })[] = taskSeeds.map(([title, category, dueDate, status], i) => ({
  id: i + 1, planId: 1, title, category, dueDate, status,
}));
// thêm các việc "đã hoàn thành" cho đủ 28/40 như thiết kế
const doneTitles = [
  'Chọn ngày cưới', 'Lập danh sách khách mời', 'Khảo sát nhà hàng', 'Chọn studio ảnh', 'Chọn váy cưới',
  'Đặt vest chú rể', 'Thiết kế thiệp', 'Chọn concept tiệc', 'Gặp bên trang trí', 'Đặt lịch thử món',
  'Xin lịch nghỉ phép', 'Chọn MC', 'Mua quà cảm ơn', 'Tạo nhóm chat gia đình', 'Thống nhất ngân sách',
  'Chọn bài hát lễ', 'Đặt phòng khách sạn', 'Chọn phù dâu phù rể', 'Chụp ảnh concept studio', 'Chọn mâm quả',
  'Làm visa trăng mật', 'Đặt tour trăng mật', 'Khám sức khỏe tiền hôn nhân', 'Đăng ký kết hôn', 'Chọn khay tráp', 'Chọn áo dài',
];
doneTitles.forEach((t, i) =>
  tasks.push({ id: 100 + i, planId: 1, title: t, category: 'Khác', dueDate: '2026-10-' + String(1 + i).padStart(2, '0'), status: 'done' }),
);
tasks.push({ id: 200, planId: 1, title: 'Chuẩn bị phong bì mừng', category: 'Khác', dueDate: '2027-02-10', status: 'todo' });
