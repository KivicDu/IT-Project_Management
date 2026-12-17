import { Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from '../features/auth/LoginPage';
import ProfilePage from '../features/auth/ProfilePage';
import RegisterPage from '../features/auth/RegisterPage';
import TasksPage from '../features/tasks/TasksPage';
import CreatePlanPage from '../features/wedding-plan/CreatePlanPage';
import { AppLayout } from '../layouts/AppLayout';
import DesignSystemPage from '../pages/DesignSystemPage';
import HomePage from '../pages/HomePage';
import PlaceholderPage from '../pages/PlaceholderPage';
import { PATHS } from './paths';
import { GuestOnly, NoPlanYet, RoleGuard } from './RoleGuard';

// Trang tạm nằm trong layout (đã có sidebar, header)
const Todo = ({ title, task }: { title: string; task: string }) => <PlaceholderPage embedded title={title} task={task} />;

/**
 * Bảng định tuyến.
 *   - /app/*   : khu vực của cặp đôi, dùng AppLayout
 *   - /admin/* : khu vực quản trị, dùng AppLayout admin
 * Mỗi khu vực được RoleGuard bảo vệ theo vai trò Customer/Admin (BKHNK-76)
 */
export default function AppRoutes() {
  return (
    <Routes>
      <Route path={PATHS.home} element={<HomePage />} />
      <Route path={PATHS.login} element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path={PATHS.register} element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route path={PATHS.createPlan} element={<RoleGuard role="couple"><NoPlanYet><CreatePlanPage /></NoPlanYet></RoleGuard>} />

      {/* Cặp đôi */}
      <Route path={PATHS.app} element={<RoleGuard role="couple" needPlan><AppLayout /></RoleGuard>}>
        <Route index element={<Navigate to="tong-quan" replace />} />
        <Route path="tong-quan" element={<Todo title="Tổng quan" task="BKHNK-106" />} />
        <Route path="cong-viec" element={<TasksPage />} />
        <Route path="khach-moi" element={<Todo title="Khách mời" task="BKHNK-103" />} />
        <Route path="khach-moi/so-do" element={<Todo title="Sơ đồ bàn tiệc" task="BKHNK-103" />} />
        <Route path="ngan-sach" element={<Todo title="Ngân sách" task="BKHNK-117" />} />
        <Route path="nha-cung-cap" element={<Todo title="Nhà cung cấp" task="BKHNK-104" />} />
        <Route path="nha-cung-cap/:id" element={<Todo title="Chi tiết nhà cung cấp" task="BKHNK-104" />} />
        <Route path="tro-ly-ai" element={<Todo title="Trợ lý AI" task="BKHNK-183" />} />
        <Route path="ho-so" element={<ProfilePage />} />
        <Route path="ho-so/:tab" element={<ProfilePage />} />
      </Route>

      {/* Quản trị viên */}
      <Route path={PATHS.admin} element={<RoleGuard role="admin"><AppLayout admin /></RoleGuard>}>
        <Route index element={<Navigate to="nha-cung-cap" replace />} />
        <Route path="nha-cung-cap" element={<Todo title="Quản lý nhà cung cấp" task="BKHNK-118" />} />
        <Route path="danh-muc" element={<Todo title="Danh mục dịch vụ" task="BKHNK-118" />} />
        <Route path="tai-khoan" element={<Todo title="Quản lý tài khoản" task="BKHNK-118" />} />
      </Route>

      {/* Xem nhanh Design System (BKHNK-61) */}
      <Route path={PATHS.designSystem} element={<DesignSystemPage />} />

      <Route path="*" element={<Navigate to={PATHS.home} replace />} />
    </Routes>
  );
}
