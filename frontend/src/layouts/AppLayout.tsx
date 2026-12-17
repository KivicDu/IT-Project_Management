// Khung layout chính (BKHNK-62): Sidebar, Header, vùng nội dung và thanh điều hướng mobile.
// Dùng chung cho cặp đôi (/app/*) và quản trị viên (/admin/*).
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell, ChevronDown, CircleHelp, ClipboardCheck, Home, LayoutGrid, LogOut, MoreHorizontal, Settings, ShieldCheck, Sparkles, Store, Users, Wallet,
} from 'lucide-react';
import { ConfirmDialog, Logo } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { taskService } from '../services';
import { cn, formatDate, formatLongDate } from '../utils/format';
import { coupleName, daysLeftOf } from '../features/wedding-plan/countdown';
import { PATHS } from '../routes/paths';

type NavItem = { to: string; label: string; icon: typeof Home; badge?: 'tasks' | 'ai' };

export const coupleNav: NavItem[] = [
  { to: PATHS.dashboard, label: 'Tổng quan', icon: LayoutGrid },
  { to: PATHS.tasks, label: 'Công việc', icon: ClipboardCheck, badge: 'tasks' },
  { to: PATHS.guests, label: 'Khách mời', icon: Users },
  { to: PATHS.budget, label: 'Ngân sách', icon: Wallet },
  { to: PATHS.vendors, label: 'Nhà cung cấp', icon: Store },
  { to: PATHS.assistant, label: 'Trợ lý AI', icon: Sparkles, badge: 'ai' },
  { to: PATHS.profile, label: 'Hồ sơ & cài đặt', icon: Settings },
];

export const adminNav: NavItem[] = [
  { to: PATHS.adminVendors, label: 'Nhà cung cấp', icon: Store },
  { to: PATHS.adminCategories, label: 'Danh mục dịch vụ', icon: LayoutGrid },
  { to: PATHS.adminUsers, label: 'Tài khoản', icon: Users },
];

// Tên hiển thị trên breadcrumb theo đoạn cuối của đường dẫn
const crumbs: Record<string, string> = {
  'tong-quan': 'Tổng quan', 'cong-viec': 'Công việc', 'khach-moi': 'Khách mời', 'so-do': 'Sơ đồ bàn tiệc',
  'ngan-sach': 'Ngân sách', 'nha-cung-cap': 'Nhà cung cấp', 'tro-ly-ai': 'Trợ lý AI', 'ho-so': 'Hồ sơ & cài đặt',
  'danh-muc': 'Danh mục dịch vụ', 'tai-khoan': 'Tài khoản người dùng',
};

export function AppLayout({ admin = false }: { admin?: boolean }) {
  const { user, plan, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [openTasks, setOpenTasks] = useState<number | null>(null);

  // Số việc chưa xong hiện cạnh mục "Công việc" (cập nhật khi đổi trang hoặc tiến độ thay đổi)
  useEffect(() => {
    if (admin) return;
    taskService.list().then((t) => setOpenTasks(t.filter((x) => x.status !== 'done').length)).catch(() => {});
  }, [admin, pathname, plan?.progress]);
  const parts = pathname.split('/').filter(Boolean);
  const crumb = crumbs[parts[2] ?? ''] ?? crumbs[parts[1] ?? ''] ?? '';
  const nav = admin ? adminNav : coupleNav;
  const shortName = user ? user.fullName.split(' ').slice(-2).join(' ') : '';

  const doLogout = async () => { await logout(); navigate(PATHS.login); };

  return (
    <div className="min-h-screen bg-page">
      {/* ---------- Sidebar (desktop) ---------- */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-forest px-4 pb-6 pt-7 lg:flex">
        <Link to={admin ? PATHS.adminVendors : PATHS.dashboard} className="px-3"><Logo dark /></Link>
        <p className="mt-4 px-3 text-[10px] font-medium tracking-wide text-forest-200">{admin ? 'CỔNG QUẢN TRỊ' : 'NGÀY VUI, CÓ NHAU'}</p>
        <nav className="mt-10 space-y-2.5">
          {nav.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn('flex h-11 items-center gap-3.5 rounded-[9px] px-3 text-[13px] transition',
                  isActive ? 'bg-forest-500 font-semibold text-white' : 'text-forest-100 hover:bg-forest-600')}
            >
              <Icon size={19} strokeWidth={1.6} />
              <span className="flex-1">{label}</span>
              {badge === 'tasks' && openTasks !== null && (
                <span className="grid size-6 place-items-center rounded-md bg-forest-400 text-[11px] font-medium text-white">{openTasks}</span>
              )}
              {badge === 'ai' && <span className="rounded-[5px] bg-sand px-2 py-1 text-[10px] font-bold text-forest">AI</span>}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto">
          {!admin && plan && (
            <Link to={PATHS.planSettings} className="block rounded-xl bg-forest-600 p-3.5 hover:bg-forest-500">
              <p className="text-[8px] font-medium tracking-wide text-[#c6d4ca]">KẾ HOẠCH CỦA CHÚNG MÌNH</p>
              <p className="mt-3 text-[18px] font-medium text-white">{coupleName(plan)}</p>
              <p className="mt-1.5 text-[10px] text-[#c6d4ca]">{formatDate(plan.weddingDate)}{plan.venue ? ` · ${plan.venue.split(',').pop()?.trim()}` : ''}</p>
              <span className="mt-3 inline-block rounded-[5px] bg-[#456552] px-2.5 py-1 text-[10px] font-medium text-white">Còn {daysLeftOf({ weddingDate: plan.weddingDate })} ngày</span>
            </Link>
          )}
          {admin && (
            <div className="rounded-xl bg-forest-600 p-4">
              <ShieldCheck size={20} className="text-forest-200" strokeWidth={1.6} />
              <p className="mt-3 text-[12px] font-medium text-white">Tôn trọng riêng tư</p>
              <p className="mt-2 text-[10px] leading-relaxed text-forest-200">Chỉ quản lý nội dung và nhà cung cấp. Không truy cập khách mời hay ngân sách của cặp đôi.</p>
            </div>
          )}
          <a href="#" className="mt-10 flex items-center gap-2.5 px-2 text-[11px] text-forest-100 hover:text-white">
            <CircleHelp size={18} strokeWidth={1.5} /> Trung tâm trợ giúp
          </a>
        </div>
      </aside>

      {/* ---------- Thanh trên cùng ---------- */}
      <header className="sticky top-0 z-20 border-b border-line bg-white lg:ml-60">
        <div className="flex h-[74px] items-center justify-between px-5 lg:h-20 lg:px-10">
          <div className="lg:hidden"><Logo size="sm" /></div>
          <div className="hidden items-center gap-4 text-[12px] lg:flex">
            <span className="text-[#727872]">{admin ? 'Quản trị hệ thống' : 'Không gian của hai bạn'}</span>
            <span className="text-[#6e7970]">/</span>
            <span className="font-medium text-ink">{crumb}</span>
          </div>
          <div className="flex items-center gap-4">
            {!admin && plan && (
              <span className="hidden rounded-md bg-sage-50 px-3 py-2 text-[10px] font-medium text-forest md:inline">{formatLongDate(plan.weddingDate)}</span>
            )}
            {/* Chuông thông báo: chức năng làm ở BKHNK-118 */}
            {!admin && (
              <button className="grid size-9 place-items-center rounded-full text-ink hover:bg-sage-50" aria-label="Thông báo">
                <Bell size={21} strokeWidth={1.5} />
              </button>
            )}
            <span className="hidden h-7 w-px bg-line lg:block" />
            {/* Tên người dùng + menu tài khoản (desktop) */}
            <div className="relative hidden lg:block">
              <button onClick={() => setMenu((v) => !v)} className="flex items-center gap-14 text-left" aria-expanded={menu}>
                <span>
                  <span className="block text-[12px] font-semibold text-forest">{admin ? 'Quản trị viên' : shortName}</span>
                  <span className="block text-[9px] text-[#727872]">{admin ? 'Quản lý nội dung' : 'Cặp đôi'}</span>
                </span>
                <ChevronDown size={16} className="text-muted" />
              </button>
              {menu && (
                <div className="absolute right-0 top-11 w-48 rounded-xl border border-line bg-white p-1.5 shadow-lg" onMouseLeave={() => setMenu(false)}>
                  {!admin && (
                    <Link to={PATHS.profile} onClick={() => setMenu(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-[12px] hover:bg-sage-50">
                      <Settings size={15} /> Hồ sơ & cài đặt
                    </Link>
                  )}
                  <button onClick={() => { setMenu(false); setConfirmLogout(true); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[12px] text-rose-600 hover:bg-rose-50">
                    <LogOut size={15} /> Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ---------- Nội dung ---------- */}
      <main className="px-5 pb-28 pt-6 lg:ml-60 lg:px-10 lg:pb-16 lg:pt-8">
        <div className="mx-auto max-w-[1120px]"><Outlet /></div>
      </main>

      {/* ---------- Thanh điều hướng mobile ---------- */}
      <MobileNav admin={admin} extraAction={
        <button onClick={() => setConfirmLogout(true)} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-[13px] text-rose-600 hover:bg-rose-50">
          <LogOut size={18} /> Đăng xuất
        </button>
      } />

      <ConfirmDialog
        open={confirmLogout}
        title="Đăng xuất khỏi WedMate?"
        message="Các thay đổi đã lưu sẽ được giữ lại."
        confirmText="Đăng xuất"
        onConfirm={doLogout}
        onClose={() => setConfirmLogout(false)}
      />
    </div>
  );
}

function MobileNav({ admin, extraAction }: { admin: boolean; extraAction?: ReactNode }) {
  const [more, setMore] = useState(false);
  const main: NavItem[] = admin
    ? adminNav
    : [
        { to: PATHS.dashboard, label: 'Tổng quan', icon: Home },
        { to: PATHS.tasks, label: 'Công việc', icon: ClipboardCheck },
        { to: PATHS.guests, label: 'Khách mời', icon: Users },
      ];
  const extra = admin ? [] : coupleNav.slice(3);
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-20 border-t border-line bg-white px-4 pb-3 lg:hidden">
        {main.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className="flex flex-1 flex-col items-center justify-center gap-1.5">
            {({ isActive }) => (
              <>
                <span className={cn('grid h-[34px] w-[65px] place-items-center rounded-[10px]', isActive ? 'bg-sage-100 text-forest' : 'text-muted')}>
                  <Icon size={21} strokeWidth={1.6} />
                </span>
                <span className={cn('text-[9px]', isActive ? 'font-semibold text-forest' : 'text-muted')}>{label}</span>
              </>
            )}
          </NavLink>
        ))}
        {(extra.length > 0 || extraAction) && (
          <button onClick={() => setMore((v) => !v)} className="flex flex-1 flex-col items-center justify-center gap-1.5 text-muted">
            <span className="grid h-[34px] w-[65px] place-items-center"><MoreHorizontal size={21} /></span>
            <span className="text-[9px]">Khác</span>
          </button>
        )}
      </nav>
      {more && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-x-3 bottom-24 rounded-2xl bg-white p-2 shadow-xl" onClick={(e) => { e.stopPropagation(); setMore(false); }}>
            {extra.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className="flex items-center gap-3 rounded-xl px-4 py-3 text-[13px] text-ink hover:bg-sage-50">
                <Icon size={18} strokeWidth={1.6} /> {label}
              </NavLink>
            ))}
            {extraAction}
          </div>
        </div>
      )}
    </>
  );
}
