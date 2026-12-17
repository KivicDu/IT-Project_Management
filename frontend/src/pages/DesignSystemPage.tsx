import { useState, type ReactNode } from 'react';
import {
  Badge, Button, Card, Checkbox, ConfirmDialog, EmptyState, ErrorState, Field, Input, LoadingState, Logo, Notice,
  PageHeader, Pagination, PillTabs, Progress, Select, Toggle, UnderlineTabs,
} from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { formatDate, formatVND } from '../utils/format';

// Màu chính của Design System (khai báo trong src/index.css, dùng qua class Tailwind: bg-forest, text-rose...)
const COLORS = [
  ['forest', 'Thương hiệu · sidebar'], ['rose', 'Nút chính · link'], ['sage-100', 'Nền thẻ nổi bật'], ['clay', 'Điểm nhấn'],
  ['ink', 'Chữ chính'], ['muted', 'Chữ phụ'], ['line', 'Đường kẻ'], ['page', 'Nền trang'],
  ['done', 'Hoàn thành'], ['doing', 'Đang làm'], ['danger', 'Lỗi · vượt ngân sách'], ['sand', 'Be'],
];
const SWATCH: Record<string, string> = {
  forest: 'bg-forest', rose: 'bg-rose', 'sage-100': 'bg-sage-100', clay: 'bg-clay', ink: 'bg-ink', muted: 'bg-muted',
  line: 'bg-line', page: 'bg-page', done: 'bg-done', doing: 'bg-doing', danger: 'bg-danger', sand: 'bg-sand',
};

/**
 * Trang xem nhanh toàn bộ Design System (BKHNK-61): màu, chữ, component dùng chung.
 * Mở tại /design-system khi chạy npm run dev.
 */
export default function DesignSystemPage() {
  const toast = useToast();
  const [tab, setTab] = useState<'all' | 'todo' | 'done'>('all');
  const [under, setUnder] = useState<'a' | 'b'>('a');
  const [checked, setChecked] = useState(true);
  const [on, setOn] = useState(false);
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(false);

  return (
    <div className="mx-auto max-w-[1120px] px-5 py-10 lg:px-10">
      <PageHeader title="Design System WedMate" subtitle="Màu sắc, kiểu chữ và component dùng chung cho toàn bộ giao diện." />

      <Section title="Logo">
        <div className="flex flex-wrap items-center gap-8">
          <Logo size="sm" /><Logo /><Logo size="lg" />
          <span className="rounded-xl bg-forest px-5 py-3"><Logo dark /></span>
        </div>
      </Section>

      <Section title="Màu sắc">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {COLORS.map(([name, note]) => (
            <div key={name}>
              <div className={`h-16 rounded-xl border border-line ${SWATCH[name]}`} />
              <p className="mt-2 text-[12px] font-medium text-ink">{name}</p>
              <p className="text-[10px] text-muted">{note}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Kiểu chữ">
        <p className="font-serif text-[36px] text-ink">Playfair Display — tiêu đề lớn</p>
        <p className="mt-2 text-[18px] font-semibold text-ink">Be Vietnam Pro 18 · tiêu đề thẻ</p>
        <p className="mt-2 text-[12px] text-ink-soft">Be Vietnam Pro 12 · nội dung chính, đầy đủ dấu tiếng Việt: Ngày vui, có nhau.</p>
        <p className="mt-2 text-[10px] text-muted">Be Vietnam Pro 10 · ghi chú, chú thích</p>
        <p className="mt-4 text-[12px] text-ink">Định dạng: {formatVND(300000000)} · {formatDate('2027-02-20')}</p>
      </Section>

      <Section title="Nút">
        <div className="flex flex-wrap gap-3">
          <Button>Chính</Button><Button variant="forest">Xanh rêu</Button><Button variant="soft">Nhẹ</Button>
          <Button variant="outline">Viền</Button><Button variant="ghost">Trong suốt</Button><Button variant="danger">Xóa</Button>
          <Button loading>Đang lưu</Button><Button size="sm">Nhỏ</Button><Button size="lg">Lớn</Button>
        </div>
      </Section>

      <Section title="Ô nhập liệu">
        <div className="grid gap-6 md:grid-cols-3">
          <Field label="Họ và tên *"><Input placeholder="Nhập họ và tên" /></Field>
          <Field label="Email *" error="Địa chỉ email chưa đúng định dạng."><Input invalid defaultValue="linh@" /></Field>
          <Field label="Nhóm khách" hint="Chọn 1 nhóm"><Select><option>Nhà trai</option><option>Nhà gái</option><option>Bạn bè</option></Select></Field>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-8">
          <Checkbox checked={checked} onChange={setChecked} label="Ghi nhớ đăng nhập" />
          <Toggle on={on} onChange={setOn} label="Nhận thông báo" />
        </div>
      </Section>

      <Section title="Nhãn, tiến độ, tab">
        <div className="flex flex-wrap gap-2">
          <Badge tone="todo">Chưa làm</Badge><Badge tone="doing">Đang làm</Badge><Badge tone="done">Hoàn thành</Badge>
          <Badge tone="danger">Quá hạn</Badge><Badge tone="sage">Nhà gái</Badge><Badge tone="rose">AI</Badge>
        </div>
        <div className="mt-6 max-w-md space-y-3">
          <Progress value={36} /><Progress value={62} color="bg-clay" /><Progress value={100} color="bg-danger" />
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <PillTabs value={tab} onChange={setTab} items={[{ value: 'all', label: 'Tất cả' }, { value: 'todo', label: 'Chưa làm' }, { value: 'done', label: 'Hoàn thành' }]} />
          <UnderlineTabs value={under} onChange={setUnder} items={[{ value: 'a', label: 'Hồ sơ cá nhân' }, { value: 'b', label: 'Kế hoạch cưới' }]} />
        </div>
        <div className="mt-6"><Pagination page={page} total={48} pageSize={10} onChange={setPage} label="công việc" /></div>
      </Section>

      <Section title="Thông báo, hộp thoại">
        <div className="grid gap-4 md:grid-cols-3">
          <Notice title="Gợi ý">Thông tin dạng nhắc nhở nhẹ.</Notice>
          <Notice tone="blush" title="Lưu ý">Danh mục sắp vượt dự toán.</Notice>
          <Notice tone="danger" title="Đã vượt ngân sách">Khoản chi vẫn được lưu.</Notice>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => toast('Đã lưu thay đổi.')}>Toast thành công</Button>
          <Button variant="outline" onClick={() => toast('Lưu thất bại, vui lòng thử lại.', 'error')}>Toast lỗi</Button>
          <Button variant="outline" onClick={() => setDialog(true)}>Hộp thoại xác nhận</Button>
        </div>
        <ConfirmDialog open={dialog} title="Xóa công việc này?" message="Thao tác không thể hoàn tác." confirmText="Xóa"
          onClose={() => setDialog(false)} onConfirm={() => setDialog(false)} />
      </Section>

      <Section title="Trạng thái trang">
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-6"><LoadingState /></Card>
          <Card className="p-6"><ErrorState title="Chưa thể tải dữ liệu." onRetry={() => toast('Đang thử lại…')} /></Card>
          <Card className="p-6"><EmptyState title="Chưa có công việc" message="Thêm công việc đầu tiên để bắt đầu." /></Card>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="mb-6 p-6">
      <p className="mb-5 text-[11px] font-medium uppercase tracking-[0.15em] text-muted">{title}</p>
      {children}
    </Card>
  );
}
