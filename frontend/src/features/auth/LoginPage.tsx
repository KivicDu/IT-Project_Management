// Màn hình 02 · Đăng nhập (BKHNK-75) — chọn vai trò Cặp đôi / Quản trị viên
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Checkbox, Field, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { authService, planService } from '../../services';
import { USE_MOCK } from '../../services/http';
import { PATHS } from '../../routes/paths';
import { homeOf } from '../../routes/RoleGuard';
import { cn } from '../../utils/format';
import { AuthShell, PasswordInput, emailOk } from './AuthShell';

export default function LoginPage() {
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const { setUser, setPlan } = useAuth();
  const [role, setRole] = useState<'couple' | 'admin'>('couple');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!emailOk(email)) return setError('Địa chỉ email chưa đúng định dạng.');
    if (!password) return setError('Vui lòng nhập mật khẩu.');
    setLoading(true); setError(null);
    try {
      const { user } = await authService.login(email, password, role);
      setUser(user);
      // Cặp đôi chưa có kế hoạch -> tạo kế hoạch trước (BKHNK-88)
      if (user.role === 'couple') {
        const p = await planService.get();
        setPlan(p);
        if (!p) return nav(PATHS.createPlan);
      }
      // Quay lại trang người dùng định mở trước khi bị yêu cầu đăng nhập (nếu đúng khu vực của vai trò)
      const area = user.role === 'admin' ? PATHS.admin : PATHS.app;
      nav(from?.startsWith(area) ? from : homeOf(user.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally { setLoading(false); }
  };

  return (
    <AuthShell>
      <h1 className="font-serif text-[36px] text-ink">Mừng bạn trở lại</h1>
      <p className="mt-2 text-[11px] text-muted">Ngày chung đôi đang chờ. Mình tiếp tục nhé?</p>

      <div className="mt-7 grid grid-cols-2 rounded-[9px] bg-sage-100 p-1">
        {(['couple', 'admin'] as const).map((r) => (
          <button key={r} type="button" onClick={() => setRole(r)}
            className={cn('h-9 rounded-[7px] text-[11px] font-medium', role === r ? 'bg-white text-forest shadow-sm' : 'text-muted')}>
            {r === 'couple' ? 'Cặp đôi' : 'Quản trị viên'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-8 space-y-6" noValidate>
        <Field label="Email">
          <Input inputSize="lg" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={role === 'admin' ? 'admin@wedmate.example' : 'linh.nguyen@example.com'} />
        </Field>
        <Field label="Mật khẩu">
          <PasswordInput value={password} onChange={setPassword} placeholder="Nhập mật khẩu" />
        </Field>
        <div className="flex items-center justify-between">
          <Checkbox checked={remember} onChange={setRemember} label="Ghi nhớ đăng nhập" />
          <a href="#" className="text-[10px] font-medium text-rose-600">Quên mật khẩu?</a>
        </div>
        {error && <p className="rounded-md bg-danger-bg px-3 py-2.5 text-[11px] text-danger">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={loading}>Đăng nhập &nbsp;→</Button>
      </form>
      {USE_MOCK && (
        <button type="button" onClick={() => {
          if (role === 'admin') { setEmail('admin@wedmate.example'); setPassword('admin123'); }
          else { setEmail('linh.nguyen@example.com'); setPassword('linh1234'); }
        }} className="mt-5 w-full rounded-lg bg-sage-50 px-4 py-3 text-left text-[10px] leading-relaxed text-forest hover:bg-sage-100">
          <span className="font-semibold">Bản dùng thử với dữ liệu mẫu.</span> Bấm vào đây để điền sẵn tài khoản {role === 'admin' ? 'quản trị viên' : 'cặp đôi'}.
        </button>
      )}
      <p className="mt-8 text-center text-[11px] text-muted">
        Chưa có tài khoản? &nbsp;<Link to={PATHS.register} className="font-medium text-rose-600">Đăng ký ngay</Link>
      </p>
    </AuthShell>
  );
}
