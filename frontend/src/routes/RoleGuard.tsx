// Bảo vệ route theo vai trò (BKHNK-76)
//   - Chưa đăng nhập                -> về trang Đăng nhập
//   - Sai vai trò (Customer/Admin)  -> về trang chính của vai trò đó
//   - Cặp đôi chưa có kế hoạch cưới -> về trang Khởi tạo kế hoạch (needPlan, BKHNK-88)
// Backend vẫn kiểm tra quyền ở mọi API; chặn ở đây chỉ để người dùng không vào nhầm trang.
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';
import { PATHS } from './paths';

export const homeOf = (role: Role) => (role === 'admin' ? PATHS.adminVendors : PATHS.dashboard);

export function RoleGuard({ role, needPlan, children }: { role: Role; needPlan?: boolean; children: ReactNode }) {
  const { user, plan, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <div className="grid min-h-screen place-items-center text-[12px] text-muted">Đang tải...</div>;
  if (!user) return <Navigate to={PATHS.login} replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <Navigate to={homeOf(user.role)} replace />;
  if (needPlan && !plan) return <Navigate to={PATHS.createPlan} replace />;
  return <>{children}</>;
}

/** Trang Khởi tạo kế hoạch: đã có kế hoạch rồi thì vào thẳng trang Tổng quan */
export function NoPlanYet({ children }: { children: ReactNode }) {
  const { plan } = useAuth();
  if (plan) return <Navigate to={PATHS.dashboard} replace />;
  return <>{children}</>;
}

/** Trang Đăng nhập / Đăng ký: đã đăng nhập rồi thì chuyển thẳng vào trong */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  if (ready && user) return <Navigate to={homeOf(user.role)} replace />;
  return <>{children}</>;
}
