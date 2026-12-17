// Màn hình 14 · Cài đặt kế hoạch cưới (BKHNK-88)
import { useState } from 'react';
import { Button, Card, ConfirmDialog, Notice } from '../../components/ui';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { planService } from '../../services';
import { formatDate, formatVND } from '../../utils/format';
import { coupleName, daysLeftOf } from './countdown';
import { PlanForm, type PlanInput } from './PlanForm';
import { WeddingCountdown } from './WeddingCountdown';

export function PlanSettingsTab() {
  const { plan, setPlan } = useAuth();
  const toast = useToast();
  const [pending, setPending] = useState<PlanInput | null>(null);
  const [busy, setBusy] = useState(false);
  if (!plan) return null;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_338px]">
      <div className="lg:col-span-2"><WeddingCountdown plan={plan} /></div>
      <Card className="p-6">
        <p className="text-[18px] font-semibold text-ink">Kế hoạch của {coupleName(plan)}</p>
        <p className="mt-2 text-[11px] text-muted">Một tài khoản, một kế hoạch. Luôn có thể điều chỉnh khi cần.</p>
        <div className="mt-8">
          <PlanForm initial={plan} onSubmit={setPending} renderSubmit={() => (
            <>
              <Notice title="Cập nhật một lần, đồng bộ toàn bộ">Ngày đếm ngược và số dư sẽ được tính lại theo thông tin mới.</Notice>
              <div className="flex justify-end"><Button type="submit" className="w-[175px]">Lưu thay đổi</Button></div>
            </>
          )} />
        </div>
      </Card>
      <Card className="h-fit p-6">
        <p className="text-[10px] font-medium tracking-wide text-muted">NGÀY CHUNG ĐÔI</p>
        <p className="mt-5 font-serif text-[32px] text-ink">{formatDate(plan.weddingDate)}</p>
        <p className="mt-2 text-[11px] text-muted">Còn {daysLeftOf({ weddingDate: plan.weddingDate })} ngày để cùng chuẩn bị.</p>
        <div className="my-6 h-px bg-line" />
        <p className="text-[14px] font-medium text-ink">{plan.venue.split(',')[0]}</p>
        <p className="mt-3 text-[11px] leading-relaxed text-muted">
          {plan.venue.split(',').slice(1).join(',').trim()}<br /><br />
          Ngân sách {formatVND(plan.budget)}
        </p>
      </Card>
      <ConfirmDialog open={!!pending} danger={false} title="Lưu thay đổi kế hoạch?" message="Ngày đếm ngược và ngân sách sẽ được tính lại theo thông tin mới."
        confirmText="Lưu thay đổi" loading={busy} onClose={() => setPending(null)}
        onConfirm={async () => {
          if (!pending) return;
          setBusy(true);
          try { setPlan(await planService.update(pending)); toast('Đã lưu thay đổi. Kế hoạch của bạn đã được cập nhật.'); setPending(null); }
          catch (e) { toast(e instanceof Error ? e.message : 'Lưu thất bại', 'error'); }
          finally { setBusy(false); }
        }} />
    </div>
  );
}
