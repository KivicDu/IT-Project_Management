// Khung chung của trang Đăng nhập / Đăng ký: ảnh bên trái (desktop), form bên phải.
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Input, Logo } from '../../components/ui';
import { Photo } from '../../components/ui/Photo';
import { PATHS } from '../../routes/paths';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-page lg:grid-cols-[664px_1fr]">
      <div className="relative hidden lg:block">
        <Photo src="/images/login.jpg" alt="Khoảnh khắc ngày cưới" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-x-0 bottom-0 bg-forest px-[52px] pb-14 pt-9">
          <p className="text-[10px] font-medium tracking-wide text-forest-100">WEDMATE · NGÀY VUI, CÓ NHAU</p>
          <p className="mt-6 font-serif text-[40px] leading-[1.25] text-white">Một kế hoạch nhỏ.<br />Một ngày thật lớn.</p>
          <p className="mt-7 text-[12px] text-forest-100">Để mỗi bước chuẩn bị đều là một kỷ niệm đẹp.</p>
        </div>
      </div>
      <div className="flex flex-col px-6 py-10 sm:px-12 lg:px-0">
        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col">
          <div className="flex items-center justify-between lg:mt-10">
            <Link to={PATHS.home}><Logo /></Link>
            <Link to={PATHS.home} className="text-[11px] text-muted hover:text-ink">←&nbsp; Trang chủ</Link>
          </div>
          <div className="my-auto py-10">{children}</div>
          <p className="text-center text-[10px] text-muted">Thông tin của bạn được bảo vệ và chỉ dành cho bạn.</p>
        </div>
      </div>
    </div>
  );
}

export function PasswordInput(p: { value: string; onChange: (v: string) => void; placeholder?: string; invalid?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input inputSize="lg" type={show ? 'text' : 'password'} value={p.value} onChange={(e) => p.onChange(e.target.value)} placeholder={p.placeholder} invalid={p.invalid} className="pr-11" />
      <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-sage-600" aria-label="Hiện mật khẩu">
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

