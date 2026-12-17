// Đếm ngược ngày cưới (BKHNK-88)
import type { Plan } from '../../types';

/** Số ngày còn lại tới ngày cưới. Ưu tiên số server tính (daysLeft), đã qua ngày cưới thì trả 0. */
export function daysLeftOf(plan: Pick<Plan, 'weddingDate' | 'daysLeft'>): number {
  if (typeof plan.daysLeft === 'number') return Math.max(0, plan.daysLeft);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(plan.weddingDate + 'T00:00:00');
  return Math.max(0, Math.round((target.getTime() - today.getTime()) / 86_400_000));
}

/** "Lan & Minh" từ họ tên cô dâu, chú rể */
export const coupleName = (plan: Pick<Plan, 'brideName' | 'groomName'>) =>
  `${plan.brideName.trim().split(/\s+/).pop()} & ${plan.groomName.trim().split(/\s+/).pop()}`;
