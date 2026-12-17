// Màn hình 13 · Hồ sơ cá nhân và đổi mật khẩu (BKHNK-76)
import { useState } from 'react';
import { Button, Card, ConfirmDialog, Field, Input } from '../../components/ui';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services';
import { emailOk } from './AuthShell';

export function ProfileTab() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ fullName: user?.fullName ?? '', email: user?.email ?? '' });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState<'profile' | 'pw' | null>(null);
  const [errors, setErrors] = useState<{ fullName?: string; email?: string }>({});

  const openConfirm = () => {
    const er: typeof errors = {};
    if (!f.fullName.trim()) er.fullName = 'Vui lòng nhập họ và tên.';
    if (!emailOk(f.email)) er.email = 'Địa chỉ email chưa đúng định dạng.';
    setErrors(er);
    if (!Object.keys(er).length) setConfirm(true);
  };

  const saveProfile = async () => {
    setBusy('profile');
    try { setUser(await authService.updateProfile({ fullName: f.fullName.trim(), email: f.email.trim() })); toast('Đã lưu thay đổi. Hồ sơ của bạn đã được cập nhật.'); setConfirm(false); }
    catch (e) { toast(e instanceof Error ? e.message : 'Lưu thất bại', 'error'); }
    finally { setBusy(null); }
  };

  const changePw = async () => {
    if (pw.next.length < 8 || !/[a-zA-Z]/.test(pw.next) || !/\d/.test(pw.next)) return setPwErr('Ít nhất 8 ký tự, bao gồm chữ và số.');
    if (pw.next !== pw.confirm) return setPwErr('Mật khẩu xác nhận chưa khớp.');
    setBusy('pw'); setPwErr(null);
    try { await authService.changePassword(pw.current, pw.next); setPw({ current: '', next: '', confirm: '' }); toast('Đã đổi mật khẩu.'); }
    catch (e) { setPwErr(e instanceof Error ? e.message : 'Đổi mật khẩu thất bại'); }
    finally { setBusy(null); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_338px]">
      <div className="space-y-6">
        <Card className="p-6">
          <p className="text-[18px] font-semibold text-ink">Hồ sơ cá nhân</p>
          <p className="mt-2 text-[11px] text-muted">Thông tin này chỉ hiển thị trong không gian của hai bạn.</p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <Field label="Họ và tên" error={errors.fullName}><Input value={f.fullName} invalid={!!errors.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
            <Field label="Email" error={errors.email}><Input type="email" value={f.email} invalid={!!errors.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          </div>
          <div className="mt-7 flex justify-end"><Button className="w-[175px]" onClick={openConfirm}>Lưu hồ sơ</Button></div>
        </Card>
        <Card className="p-6">
          <p className="text-[18px] font-semibold text-ink">Bảo mật tài khoản</p>
          <p className="mt-2 text-[11px] text-muted">Đổi mật khẩu thường xuyên để bảo vệ kế hoạch của hai bạn.</p>
          <div className="mt-8 space-y-6">
            <Field label="Mật khẩu hiện tại"><Input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
            <div className="grid gap-6 md:grid-cols-2">
              <Field label="Mật khẩu mới"><Input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} placeholder="Nhập mật khẩu mới" /></Field>
              <Field label="Xác nhận mật khẩu mới"><Input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} placeholder="Nhập lại mật khẩu" /></Field>
            </div>
            {pwErr ? <p className="text-[10px] text-danger">{pwErr}</p> : <p className="text-[10px] text-subtle">Ít nhất 8 ký tự, bao gồm chữ và số.</p>}
          </div>
          <div className="mt-7 flex justify-end"><Button className="w-[175px]" loading={busy === 'pw'} onClick={changePw} disabled={!pw.current}>Đổi mật khẩu</Button></div>
        </Card>
      </div>
      <Card className="h-fit p-6">
        <p className="text-[10px] font-medium tracking-wide text-muted">TÀI KHOẢN CỦA BẠN</p>
        <p className="mt-5 font-serif text-[32px] text-ink">{user?.fullName.split(' ').slice(-2).join(' ')}</p>
        <p className="mt-2 text-[11px] text-muted">{user?.role === 'admin' ? 'Quản trị viên' : 'Cặp đôi'} · Đang hoạt động</p>
        <div className="my-6 h-px bg-line" />
        <p className="text-[10px] font-medium tracking-wide text-muted">QUYỀN RIÊNG TƯ</p>
        <p className="mt-4 text-[11px] leading-relaxed text-muted">Dữ liệu khách mời và ngân sách chỉ thuộc về tài khoản của bạn. Quản trị viên không thể xem các thông tin này.</p>
      </Card>
      <ConfirmDialog open={confirm} danger={false} title="Lưu hồ sơ mới?" message="Thông tin tài khoản sẽ được cập nhật theo nội dung bạn vừa nhập."
        confirmText="Lưu thay đổi" loading={busy === 'profile'} onClose={() => setConfirm(false)} onConfirm={saveProfile} />
    </div>
  );
}
