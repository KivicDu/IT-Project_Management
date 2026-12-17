// Màn hình 04 · Khởi tạo kế hoạch cưới (BKHNK-88) — tài khoản mới phải tạo kế hoạch trước khi vào trong
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info } from 'lucide-react';
import { Button, ConfirmDialog, Logo } from '../../components/ui';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { planService } from '../../services';
import { PATHS } from '../../routes/paths';
import { PlanForm } from './PlanForm';

export default function CreatePlanPage() {
  const { user, setPlan, logout } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="min-h-screen bg-page px-5 py-8 md:px-24 md:py-12">
      <div className="flex items-center justify-between">
        <Logo />
        <span className="hidden text-[10px] text-muted sm:block">Đã đăng nhập với {user?.email}</span>
      </div>

      <div className="mx-auto mt-14 max-w-[960px] rounded-2xl bg-white p-6 md:p-11">
        <p className="text-[10px] font-medium tracking-wide text-rose">BƯỚC ĐẦU TIÊN CỦA HAI BẠN</p>
        <h1 className="mt-4 font-serif text-[30px] text-ink md:text-[36px]">Kể một chút về ngày chung đôi.</h1>
        <p className="mt-3 text-[12px] text-muted">Một kế hoạch riêng cho hai bạn, bắt đầu từ những thông tin cơ bản nhất.</p>
        <div className="mt-6 flex items-center gap-2.5 rounded-lg bg-sage-50 px-4 py-3.5 text-[10px] text-forest">
          <Info size={14} /> Mỗi tài khoản có 1 kế hoạch cưới. Bạn có thể cập nhật thông tin bất cứ lúc nào trong phần cài đặt.
        </div>
        <div className="mt-8">
          <PlanForm
            onSubmit={async (p) => {
              setLoading(true);
              try {
                const created = await planService.create(p);
                setPlan(created);
                toast('Đã tạo kế hoạch của hai bạn!');
                nav(PATHS.dashboard);
              } catch (e) {
                toast(e instanceof Error ? e.message : 'Không thể tạo kế hoạch', 'error');
              } finally { setLoading(false); }
            }}
            renderSubmit={() => (
              <Button type="submit" size="lg" className="mt-4 w-full" loading={loading}>Tạo kế hoạch của chúng mình &nbsp; →</Button>
            )}
          />
        </div>
      </div>
      <button onClick={() => setConfirm(true)} className="mx-auto mt-10 block text-[11px] text-muted hover:text-ink">Đăng xuất</button>
      <ConfirmDialog open={confirm} title="Đăng xuất khỏi WedMate?" message="Các thay đổi đã lưu sẽ được giữ lại." confirmText="Đăng xuất"
        onClose={() => setConfirm(false)} onConfirm={async () => { await logout(); nav(PATHS.login); }} />
    </div>
  );
}
