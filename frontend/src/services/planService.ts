// Kế hoạch cưới — API /api/plan (BKHNK-86). Mỗi tài khoản cặp đôi có đúng 1 kế hoạch.
import { USE_MOCK, get, post, put } from './http';
import { mockPlan } from './mock/store';
import type { Plan } from '../types';

export type PlanInput = Omit<Plan, 'id' | 'daysLeft' | 'progress'>;

export const planService = {
  /** null nếu chưa tạo kế hoạch */
  get: () => (USE_MOCK ? mockPlan.get() : get<Plan | null>('/plan')),
  create: (p: PlanInput) => (USE_MOCK ? mockPlan.create(p) : post<Plan>('/plan', p)),
  update: (p: Partial<PlanInput>) => (USE_MOCK ? mockPlan.update(p) : put<Plan>('/plan', p)),
};
