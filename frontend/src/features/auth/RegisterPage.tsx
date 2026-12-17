// Màn hình 03 · Đăng ký tài khoản cặp đôi (BKHNK-75)
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Checkbox, Field, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services';
import { PATHS } from '../../routes/paths';
import { AuthShell, PasswordInput, emailOk } from './AuthShell';

export default function RegisterPage() {
  const nav = useNavigate();
  const { setUser, setPlan } = useAuth();
  const [f, setF] = useState({ fullName: '', email: '', password: '' });
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!f.fullName.trim()) er.fullName = 'Vui lòng nhập họ và tên.';
    if (!emailOk(f.email)) er.email = 'Địa chỉ email chưa đúng định dạng.';
    if (f.password.length < 8 || !/[a-zA-Z]/.test(f.password) || !/\d/.test(f.password)) er.password = 'Ít nhất 8 ký tự, bao gồm chữ và số.';
    if (!agree) er.agree = 'Vui lòng đồng ý với điều khoản để tiếp tục.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setLoading(true);
    try {
      const { user } = await authService.register(f.fullName.trim(), f.email, f.password);
      setUser(user);
      setPlan(null);
      nav(PATHS.createPlan); // tài khoản mới: tạo kế hoạch cưới trước
    } catch (err) {
      setErrors({ email: err instanceof Error ? err.message : 'Đăng ký thất bại' });
    } finally { setLoading(false); }
  };

  return (
    <AuthShell>
      <h1 className="font-serif text-[36px] text-ink">Bắt đầu chuyện của hai bạn</h1>
      <p className="mt-2 text-[11px] text-muted">Tạo tài khoản để cùng chuẩn bị một ngày thật đáng nhớ.</p>
      <form onSubmit={submit} className="mt-10 space-y-6" noValidate>
        <Field label="Họ và tên *" error={errors.fullName}>
          <Input inputSize="lg" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} placeholder="Nhập họ và tên của bạn" invalid={!!errors.fullName} />
        </Field>
        <Field label="Email *" error={errors.email}>
          <Input inputSize="lg" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="Nhập email của bạn" invalid={!!errors.email} />
        </Field>
        <Field label="Mật khẩu *" error={errors.password} hint="Ít nhất 8 ký tự, bao gồm chữ và số.">
          <PasswordInput value={f.password} onChange={(v) => setF({ ...f, password: v })} placeholder="Nhập mật khẩu" invalid={!!errors.password} />
        </Field>
        <div>
          <Checkbox checked={agree} onChange={setAgree} label={<span>Tôi đồng ý với <a className="text-rose-600" href="#">Điều khoản sử dụng</a> và <a className="text-rose-600" href="#">Chính sách bảo mật</a>.</span>} />
          {errors.agree && <p className="mt-1.5 text-[10px] text-danger">{errors.agree}</p>}
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>Tạo tài khoản &nbsp;→</Button>
      </form>
      <p className="mt-8 text-center text-[11px] text-muted">
        Đã có tài khoản? &nbsp;<Link to={PATHS.login} className="font-medium text-rose-600">Đăng nhập</Link>
      </p>
    </AuthShell>
  );
}
