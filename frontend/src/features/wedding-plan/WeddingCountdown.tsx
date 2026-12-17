// Thẻ đồng hồ đếm ngược ngày cưới (BKHNK-88)
import { useEffect, useState } from 'react';
import { CalendarHeart } from 'lucide-react';
import { Card } from '../../components/ui';
import { formatDate } from '../../utils/format';
import type { Plan } from '../../types';
import { daysLeftOf } from './countdown';

function untilMidnight() {
  const now = new Date();
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next.getTime() - now.getTime();
}

/** Tự cập nhật khi qua ngày mới (để trang mở qua đêm vẫn đúng) */
function useToday() {
  const [, setTick] = useState(0);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const schedule = () => { t = setTimeout(() => { setTick((x) => x + 1); schedule(); }, untilMidnight() + 1000); };
    schedule();
    return () => clearTimeout(t);
  }, []);
}

export function WeddingCountdown({ plan }: { plan: Plan }) {
  useToday();
  // daysLeft của server chỉ đúng tại lúc tải; tính lại theo ngày hiện tại của máy
  const days = daysLeftOf({ weddingDate: plan.weddingDate });
  const progress = plan.progress ?? 0;
  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 text-[10px] font-medium tracking-wide text-muted">
        <CalendarHeart size={15} strokeWidth={1.6} /> ĐẾM NGƯỢC NGÀY CHUNG ĐÔI
      </div>
      {days > 0 ? (
        <p className="mt-5 flex items-end gap-3">
          <span className="font-serif text-[65px] leading-none text-ink">{days}</span>
          <span className="pb-2 text-[12px] text-muted">ngày nữa</span>
        </p>
      ) : (
        <p className="mt-5 font-serif text-[32px] text-ink">Hôm nay là ngày cưới!</p>
      )}
      <p className="mt-3 text-[11px] text-muted">{formatDate(plan.weddingDate)}{plan.venue ? ` · ${plan.venue}` : ''}</p>
      <div className="mt-5">
        <div className="flex justify-between text-[10px] text-muted"><span>Tiến độ chuẩn bị</span><span className="font-medium text-ink">{progress}%</span></div>
        <div className="mt-2 h-[5px] overflow-hidden rounded-full bg-sage-100">
          <div className="h-full rounded-full bg-sage-500" style={{ width: `${Math.min(100, progress)}%` }} />
        </div>
      </div>
    </Card>
  );
}
