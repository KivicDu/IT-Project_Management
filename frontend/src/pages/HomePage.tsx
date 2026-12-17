// 01 · Trang chủ
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Logo } from '../components/ui';
import { Photo } from '../components/ui/Photo';

const features = [
  ['Không gian của hai bạn', 'Lưu hồ sơ và kế hoạch cưới trong một không gian riêng tư, dễ dàng quản lý.'],
  ['Checklist thật nhẹ đầu', 'Công việc theo từng mốc thời gian. Luôn biết việc gì cần làm tiếp theo.'],
  ['Khách mời thêm gần gũi', 'Quản lý RSVP, nhóm khách và sắp bàn để ai cũng có một chỗ ngồi phù hợp.'],
  ['Ngân sách trong tầm tay', 'Dự trù, theo dõi khoản chi và nhận cảnh báo trước những phát sinh.'],
  ['Gặp đúng người đồng hành', 'Khám phá nhà hàng, studio, trang trí và trang phục từ danh sách mẫu.'],
  ['Luôn có WedMate AI', 'Hỏi một điều nhỏ, gỡ một nỗi lo. Nhận tư vấn riêng cho kế hoạch cưới.'],
];
const steps = [
  ['Tạo không gian chung', 'Đăng ký và đặt tên cho kế hoạch của riêng hai bạn.'],
  ['Kể về ngày trọng đại', 'Ngày cưới, địa điểm, ngân sách — một khởi đầu vừa đủ.'],
  ['Cùng nhau chuẩn bị', 'Thêm công việc, mời người thân và tận hưởng từng cột mốc.'],
];

export default function Home() {
  return (
    <div className="min-h-screen bg-page">
      <div className="mx-auto max-w-[1248px] px-5 md:px-8">
        {/* Header */}
        <header className="flex h-24 items-center justify-between">
          <Logo size="lg" />
          <nav className="hidden items-center gap-20 text-[12px] text-muted md:flex">
            <a href="#tinh-nang" className="hover:text-ink">Tính năng</a>
            <a href="#bat-dau" className="hover:text-ink">Cách bắt đầu</a>
            <a href="#tinh-nang" className="hover:text-ink">Nhà cung cấp</a>
          </nav>
          <div className="flex items-center gap-6 md:gap-12">
            <Link to="/dang-nhap" className="text-[12px] font-medium text-forest hover:underline">Đăng nhập</Link>
            <Link to="/dang-ky" className="hidden h-12 items-center rounded-[7px] bg-rose px-5 text-[12px] font-medium text-white hover:bg-rose-600 sm:inline-flex">
              Bắt đầu ngay &nbsp;→
            </Link>
          </div>
        </header>

        {/* Hero */}
        <section className="grid items-center gap-12 pb-14 pt-6 lg:grid-cols-[1fr_572px] lg:pt-12">
          <div>
            <p className="text-[11px] font-medium tracking-wide text-rose">NGÀY VUI, CÓ NHAU</p>
            <h1 className="mt-6 font-serif text-[44px] leading-[1.2] text-ink md:text-[62px]">
              Một ngày cưới.<br />Vạn điều chuẩn bị.
            </h1>
            <p className="font-serif text-[44px] leading-[1.3] text-rose md:text-[62px]">Có WedMate.</p>
            <p className="mt-6 max-w-[400px] text-[12px] leading-relaxed text-muted">
              Từ lời mời đầu tiên đến khoảnh khắc nói “Đồng ý”. Lên kế hoạch, quản lý ngân sách và tìm người đồng hành — tất cả trong một không gian dành riêng cho hai bạn.
            </p>
            <div className="mt-12 flex flex-wrap gap-4">
              <Link to="/dang-ky" className="inline-flex h-12 items-center rounded-[7px] bg-rose px-6 text-[12px] font-medium text-white hover:bg-rose-600">
                Bắt đầu kế hoạch cưới &nbsp; →
              </Link>
              <a href="#tinh-nang" className="inline-flex h-12 items-center rounded-[7px] bg-sage-100 px-6 text-[12px] font-medium text-forest hover:bg-sage-200">
                Khám phá tính năng
              </a>
            </div>
            <p className="mt-6 text-[10px] text-muted">Miễn phí bắt đầu &nbsp;·&nbsp; Dành riêng cho cặp đôi Việt</p>
          </div>

          <div className="relative pb-10 lg:pb-0">
            <Photo src="/images/hero.jpg" alt="Ảnh cưới — Khoảnh khắc chung đôi" className="h-[420px] w-full rounded-[120px_120px_20px_20px] md:h-[614px] md:rounded-[160px_160px_24px_24px]" />
            <div className="absolute -bottom-3 left-0 w-[275px] rounded-xl bg-white p-6 shadow-[0_10px_30px_rgba(37,67,56,0.08)] lg:-left-10 lg:bottom-[-14px]">
              <p className="text-[8px] font-medium tracking-wide text-muted">NGÀY CHUNG ĐÔI</p>
              <p className="mt-3 font-serif text-[28px] text-ink">Linh &amp; Minh</p>
              <p className="mt-3 text-[10px] text-muted">20.02.2027 &nbsp;·&nbsp; 86 ngày đếm ngược</p>
            </div>
          </div>
        </section>

        {/* Lời hứa */}
        <section className="grid gap-5 border-t border-line py-8 sm:grid-cols-3">
          {['Kế hoạch rõ ràng', 'Ngân sách an tâm', 'Ngày vui trọn vẹn'].map((t, i) => (
            <p key={t} className="flex items-baseline gap-6 text-[17px] text-forest">
              <span className="text-[11px] text-muted">0{i + 1}</span>{t}
            </p>
          ))}
        </section>

        {/* Tính năng */}
        <section id="tinh-nang" className="pt-16">
          <p className="text-[10px] font-medium tracking-wide text-rose">ÍT LO TOAN HƠN, NHIỀU YÊU THƯƠNG HƠN</p>
          <h2 className="mt-4 font-serif text-[32px] text-ink md:text-[40px]">Mọi điều cần cho hành trình chung đôi</h2>
          <p className="mt-3 text-[12px] text-muted">Sáu người bạn nhỏ, cùng hai bạn chuẩn bị một ngày thật lớn.</p>
          <div className="mt-11 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(([title, desc], i) => (
              <div key={title} className={`rounded-xl p-6 ${i === 5 ? 'bg-sage-100' : 'bg-white'}`}>
                <p className="text-[11px] text-muted">0{i + 1}</p>
                <p className="mt-6 text-[17px] font-semibold text-forest">{title}</p>
                <p className="mt-5 max-w-[240px] text-[11px] leading-relaxed text-muted">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Các bước */}
        <section id="bat-dau" className="pt-24">
          <h2 className="font-serif text-[32px] text-ink md:text-[40px]">Bắt đầu từ một lời hẹn.</h2>
          <p className="mt-3 text-[12px] text-muted">Chỉ vài bước nhỏ để biến những ý tưởng thành một kế hoạch rõ ràng.</p>
          <div className="mt-11 grid gap-10 sm:grid-cols-3">
            {steps.map(([title, desc], i) => (
              <div key={title} className="flex gap-5">
                <span className="font-serif text-[32px] leading-none text-clay">0{i + 1}</span>
                <div>
                  <p className="pt-2 text-[15px] font-semibold text-forest">{title}</p>
                  <p className="mt-6 max-w-[200px] text-[11px] leading-relaxed text-muted">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mt-24 flex flex-col gap-8 rounded-xl bg-forest px-8 py-10 md:flex-row md:items-center md:justify-between md:px-12 md:py-14">
          <div>
            <h2 className="font-serif text-[30px] text-white md:text-[40px]">Ngày đẹp nhất, bắt đầu từ hôm nay.</h2>
            <p className="mt-4 text-[12px] text-forest-200">Để WedMate lo phần kế hoạch. Hai bạn lo phần hạnh phúc.</p>
          </div>
          <Link to="/dang-ky" className="inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-[7px] bg-rose px-6 text-[12px] font-medium text-white hover:bg-rose-600 md:self-auto">
            Tạo kế hoạch miễn phí <ArrowRight size={14} />
          </Link>
        </section>

        {/* Footer */}
        <footer className="flex flex-col gap-4 py-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[24px] font-semibold text-forest">wedmate</p>
            <p className="mt-3 text-[10px] text-muted">Một hành trình đẹp. Một ngày chung đôi.</p>
          </div>
          <div className="flex gap-8 text-[10px] text-muted">
            <a href="#">Quyền riêng tư</a><a href="#">Điều khoản</a><a href="#">Liên hệ</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
