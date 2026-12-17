// Form thông tin kế hoạch — dùng ở "04 · Khởi tạo kế hoạch" và "14 · Cài đặt kế hoạch"
import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { Field, Input } from '../../components/ui';
import type { PlanInput } from '../../services';

export type { PlanInput };

const toNumber = (s: string) => Number(s.replace(/\./g, '').replace(/[^\d-]/g, '')) || 0;
const fmt = (n: number) => (n ? new Intl.NumberFormat('vi-VN').format(n) : '');

export function PlanForm({ initial, onSubmit, renderSubmit, cols = 'md:grid-cols-2' }: {
  initial?: Partial<PlanInput>;
  onSubmit: (p: PlanInput) => void;
  renderSubmit: (submitting: boolean) => ReactNode;
  cols?: string;
}) {
  const [f, setF] = useState({
    name: initial?.name ?? '',
    brideName: initial?.brideName ?? '',
    groomName: initial?.groomName ?? '',
    weddingDate: initial?.weddingDate ?? '',
    venue: initial?.venue ?? '',
    budgetText: fmt(initial?.budget ?? 0),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!f.name.trim()) er.name = 'Vui lòng nhập tên kế hoạch.';
    if (!f.brideName.trim()) er.brideName = 'Vui lòng nhập tên cô dâu.';
    if (!f.groomName.trim()) er.groomName = 'Vui lòng nhập tên chú rể.';
    if (!f.weddingDate) er.weddingDate = 'Vui lòng chọn ngày cưới.';
    const budget = toNumber(f.budgetText);
    if (budget < 0) er.budget = 'Ngân sách phải lớn hơn hoặc bằng 0.';
    setErrors(er);
    if (Object.keys(er).length) return;
    onSubmit({ name: f.name.trim(), brideName: f.brideName.trim(), groomName: f.groomName.trim(), weddingDate: f.weddingDate, venue: f.venue.trim(), budget });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <Field label="Tên kế hoạch *" error={errors.name}>
        <Input inputSize="lg" value={f.name} onChange={set('name')} placeholder="Đám cưới Linh & Minh" invalid={!!errors.name} />
      </Field>
      <div className={`grid gap-6 ${cols}`}>
        <Field label="Tên cô dâu *" error={errors.brideName}>
          <Input inputSize="lg" value={f.brideName} onChange={set('brideName')} placeholder="Nguyễn Thảo Linh" invalid={!!errors.brideName} />
        </Field>
        <Field label="Tên chú rể *" error={errors.groomName}>
          <Input inputSize="lg" value={f.groomName} onChange={set('groomName')} placeholder="Trần Hoàng Minh" invalid={!!errors.groomName} />
        </Field>
        <Field label="Ngày cưới *" error={errors.weddingDate}>
          <Input inputSize="lg" type="date" value={f.weddingDate} onChange={set('weddingDate')} invalid={!!errors.weddingDate} />
        </Field>
        <Field label="Địa điểm tổ chức">
          <Input inputSize="lg" value={f.venue} onChange={set('venue')} placeholder="The Adora Center, TP. Hồ Chí Minh" />
        </Field>
      </div>
      <Field label="Ngân sách dự kiến (₫)" error={errors.budget} hint="Nhập số tiền từ 0 ₫ trở lên. Không bao gồm dấu âm.">
        <Input
          inputSize="lg"
          inputMode="numeric"
          value={f.budgetText}
          onChange={(e) => {
            const raw = e.target.value;
            setF({ ...f, budgetText: raw.trim().startsWith('-') ? raw : fmt(toNumber(raw)) });
          }}
          placeholder="300.000.000"
          invalid={!!errors.budget}
        />
      </Field>
      {renderSubmit(false)}
    </form>
  );
}
