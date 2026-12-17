// Bộ component dùng chung, bám theo style trong Figma.
import {
  forwardRef, useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes,
} from 'react';
import { AlertCircle, Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '../../utils/format';

/* ---------------- Logo ---------------- */
export function Logo({ dark = false, size = 'md' }: { dark?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  const text = { sm: 'text-[22px]', md: 'text-[25px]', lg: 'text-[30px]' }[size];
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="relative h-6 w-8 shrink-0">
        <span className={cn('absolute left-0 top-0 size-[19px] rounded-full border-2', dark ? 'border-sand' : 'border-clay')} />
        <span className={cn('absolute left-[11px] top-[4px] size-[19px] rounded-full border-2', dark ? 'border-forest-200' : 'border-sage-600')} />
      </span>
      <span className={cn('font-semibold tracking-tight', text, dark ? 'text-white' : 'text-forest')}>wedmate</span>
    </span>
  );
}

/* ---------------- Button ---------------- */
type BtnVariant = 'primary' | 'forest' | 'soft' | 'outline' | 'ghost' | 'danger';
const btnStyles: Record<BtnVariant, string> = {
  primary: 'bg-rose text-white hover:bg-rose-600',
  forest: 'bg-forest text-white hover:bg-forest-600',
  soft: 'bg-sage-50 text-ink hover:bg-sage-100',
  outline: 'bg-white text-ink border border-line hover:bg-sage-50',
  ghost: 'text-ink hover:bg-sage-50',
  danger: 'bg-danger text-white hover:opacity-90',
};
export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; loading?: boolean }
>(({ variant = 'primary', size = 'md', loading, className, children, disabled, ...p }, ref) => (
  <button
    ref={ref}
    disabled={disabled || loading}
    className={cn(
      'inline-flex items-center justify-center gap-2 rounded-[7px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60',
      size === 'sm' && 'h-[31px] px-3 text-[11px]',
      size === 'md' && 'h-[42px] px-4 text-[12px]',
      size === 'lg' && 'h-12 px-6 text-[12px]',
      btnStyles[variant],
      className,
    )}
    {...p}
  >
    {loading && <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
    {children}
  </button>
));

/* ---------------- Card ---------------- */
export const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn('rounded-xl bg-white', className)}>{children}</div>
);

/* ---------------- Page header ---------------- */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="font-serif text-[28px] leading-tight text-ink md:text-[32px]">{title}</h1>
        {subtitle && <p className="mt-2 text-[12px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

/* ---------------- Form fields ---------------- */
export function Field({ label, error, hint, children, className }: {
  label?: string; error?: string | null; hint?: string; children: ReactNode; className?: string;
}) {
  return (
    <label className={cn('block', className)}>
      {label && <span className="mb-2.5 block text-[11px] font-medium text-ink-soft">{label}</span>}
      {children}
      {error ? (
        <span className="mt-1.5 block text-[10px] text-danger">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-[10px] text-subtle">{hint}</span>
      ) : null}
    </label>
  );
}

const fieldBase =
  'w-full rounded-[7px] border bg-white px-3.5 text-[12px] text-ink outline-none transition placeholder:text-[#a3aaa1] focus:border-sage-600 focus:ring-2 focus:ring-sage-100';
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; inputSize?: 'md' | 'lg' }>(
  ({ className, invalid, inputSize = 'md', ...p }, ref) => (
    <input
      ref={ref}
      className={cn(fieldBase, inputSize === 'lg' ? 'h-12' : 'h-11', invalid ? 'border-danger' : 'border-field', className)}
      {...p}
    />
  ),
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, children, ...p }, ref) => (
  <select ref={ref} className={cn(fieldBase, 'h-11 border-field pr-8', className)} {...p}>
    {children}
  </select>
));

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-[11px] text-ink-soft">
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition',
          checked ? 'border-sage-600 bg-sage-600 text-white' : 'border-field bg-white',
        )}
      >
        {checked && <Check size={12} strokeWidth={3} />}
      </button>
      {label}
    </label>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="inline-flex items-center gap-2.5 text-[11px] text-ink-soft">
      <span className={cn('relative h-[21px] w-9 rounded-full transition', on ? 'bg-sage-600' : 'bg-[#d6d9d3]')}>
        <span className={cn('absolute top-[3px] size-[15px] rounded-full bg-white shadow transition-all', on ? 'left-[18px]' : 'left-[3px]')} />
      </span>
      {label}
    </button>
  );
}

/* ---------------- Badges & progress ---------------- */
export function Badge({ tone = 'todo', children, className }: { tone?: 'todo' | 'doing' | 'done' | 'danger' | 'sage' | 'rose'; children: ReactNode; className?: string }) {
  const t = {
    todo: 'bg-todo-bg text-todo',
    doing: 'bg-doing-bg text-doing',
    done: 'bg-done-bg text-done',
    danger: 'bg-danger-bg text-danger',
    sage: 'bg-sage-100 text-forest',
    rose: 'bg-rose-50 text-rose-600',
  }[tone];
  return <span className={cn('inline-flex h-[25px] items-center rounded-md px-2.5 text-[10px] font-medium', t, className)}>{children}</span>;
}

export function Progress({ value, color = 'bg-sage-500', height = 'h-[5px]' }: { value: number; color?: string; height?: string }) {
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-[#f0f1ec]', height)}>
      <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

/* ---------------- Tabs dạng pill ---------------- */
export function PillTabs<T extends string>({ value, onChange, items }: {
  value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode }[];
}) {
  return (
    <div className="inline-flex flex-wrap rounded-[10px] bg-white p-1">
      {items.map((it) => (
        <button
          key={it.value}
          onClick={() => onChange(it.value)}
          className={cn(
            'h-9 rounded-[7px] px-4 text-[11px] font-medium transition',
            value === it.value ? 'bg-sage-100 text-forest' : 'text-muted hover:text-ink',
          )}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

/* Tabs gạch chân (Hồ sơ / Admin / Khách mời) */
export function UnderlineTabs<T extends string>({ value, onChange, items, className }: {
  value: T; onChange: (v: T) => void; items: { value: T; label: string }[]; className?: string;
}) {
  return (
    <div className={cn('flex gap-10 border-b border-line px-5', className)}>
      {items.map((it) => (
        <button
          key={it.value}
          onClick={() => onChange(it.value)}
          className={cn(
            'relative pb-4 pt-5 text-[12px] font-medium transition',
            value === it.value ? 'text-forest' : 'text-muted hover:text-ink',
          )}
        >
          {it.label}
          {value === it.value && <span className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-forest" />}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Pagination ---------------- */
export function Pagination({ page, total, pageSize, onChange, label }: {
  page: number; total: number; pageSize: number; onChange: (p: number) => void; label: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const nums: (number | '…')[] = [];
  for (let i = 1; i <= pages; i++) {
    if (pages <= 6 || i <= 3 || i === pages || Math.abs(i - page) <= 0) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[10px] text-muted">
      <span>Hiển thị {from}–{to} trong {total} {label}</span>
      <div className="flex items-center gap-1">
        <button className="grid size-7 place-items-center rounded hover:bg-sage-50 disabled:opacity-30" disabled={page === 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft size={14} />
        </button>
        {nums.map((n, i) =>
          n === '…' ? <span key={i} className="px-1.5">…</span> : (
            <button key={i} onClick={() => onChange(n)} className={cn('grid size-7 place-items-center rounded text-[11px]', n === page ? 'bg-sage-100 font-semibold text-forest' : 'hover:bg-sage-50')}>
              {n}
            </button>
          ),
        )}
        <button className="grid size-7 place-items-center rounded hover:bg-sage-50 disabled:opacity-30" disabled={page === pages} onClick={() => onChange(page + 1)}>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, children, footer, width = 'max-w-[648px]' }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1c2a23]/40 p-0 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        className={cn('max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl', width)}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-start justify-between">
          <h2 className="font-serif text-[22px] text-ink">{title}</h2>
          <button onClick={onClose} className="text-muted hover:text-ink" aria-label="Đóng"><X size={20} /></button>
        </div>
        {children}
        {footer && <div className="mt-7 flex justify-end gap-3">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------------- Hộp xác nhận (xóa, đăng xuất...) ---------------- */
export function ConfirmDialog({ open, title, message, confirmText, onConfirm, onClose, loading, danger = true }: {
  open: boolean; title: string; message: ReactNode; confirmText: string; onConfirm: () => void; onClose: () => void; loading?: boolean; danger?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#1c2a23]/40 p-4" onMouseDown={onClose}>
      <div className="w-full max-w-[360px] rounded-2xl bg-white p-5 shadow-xl" onMouseDown={(e) => e.stopPropagation()}>
        <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
        <p className="mt-4 text-[11px] leading-relaxed text-muted">{message}</p>
        <div className="mt-8 flex gap-2.5">
          <Button variant="outline" size="sm" onClick={onClose}>Hủy</Button>
          <Button variant={danger ? 'primary' : 'forest'} size="sm" className="flex-1" onClick={onConfirm} loading={loading}>{confirmText}</Button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 3 trạng thái dữ liệu (theo khung 17 · Trạng thái dữ liệu) ---------------- */
export function LoadingState({ text = 'Đang tải...' }: { text?: string }) {
  return (
    <div className="rounded-xl bg-white p-5">
      <p className="text-[10px] text-muted">{text}</p>
      <div className="mt-7 space-y-3.5">
        <div className="skeleton h-3.5 w-11/12" />
        <div className="skeleton h-3.5 w-3/4" />
        <div className="skeleton h-3.5 w-5/6" />
      </div>
      <p className="mt-6 text-[9px] text-subtle">Vui lòng chờ trong giây lát.</p>
    </div>
  );
}

export function ErrorState({ title, onRetry }: { title: string; onRetry?: () => void }) {
  return (
    <div className="rounded-xl bg-white p-5">
      <div className="flex items-center gap-2.5">
        <span className="grid size-[26px] place-items-center rounded-md bg-danger-bg text-danger"><AlertCircle size={15} /></span>
        <p className="text-[12px] font-semibold text-ink">{title}</p>
      </div>
      <p className="mt-6 text-[10px] leading-relaxed text-muted">Kết nối đang gián đoạn.<br />Dữ liệu đã lưu của bạn vẫn an toàn.</p>
      {onRetry && <Button variant="outline" size="sm" className="mt-8" onClick={onRetry}>Thử lại</Button>}
    </div>
  );
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start rounded-xl bg-white p-6">
      <p className="text-[14px] font-semibold text-ink">{title}</p>
      <p className="mt-3 max-w-sm text-[11px] leading-relaxed text-muted">{message}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* ---------------- Thông báo ngữ cảnh ---------------- */
export function Notice({ tone = 'sage', title, children }: { tone?: 'sage' | 'danger' | 'blush'; title?: string; children?: ReactNode }) {
  const t = { sage: 'bg-sage-50 text-forest', danger: 'bg-danger-bg text-danger', blush: 'bg-blush text-[#4a5042]' }[tone];
  return (
    <div className={cn('rounded-lg px-4 py-3.5', t)}>
      {title && <p className="text-[12px] font-semibold">{title}</p>}
      {children && <div className={cn('text-[10px] leading-relaxed opacity-90', title && 'mt-1.5')}>{children}</div>}
    </div>
  );
}
