// "Backend giả" chạy ngay trong trình duyệt để test giao diện khi backend chưa xong.
// Mọi hàm đều async + có độ trễ nhỏ để thấy được trạng thái "đang tải".
import * as db from './data';
import { ApiError, safeStorage } from '../http';
import type { AuthResult, Plan, Role, Task, User } from '../../types';

export const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
let nextId = 10_000;
export const newId = () => ++nextId;

const UID_KEY = 'wedmate_mock_uid';
let currentUserId: number | null = Number(safeStorage.get(UID_KEY)) || null;

function me() {
  const u = db.users.find((x) => x.id === currentUserId);
  if (!u) throw new ApiError('Phiên đăng nhập đã hết hạn.', 401);
  return u;
}
const publicUser = ({ password: _p, ...u }: User & { password: string }): User => u;
const signIn = (u: User & { password: string }): AuthResult => {
  currentUserId = u.id;
  safeStorage.set(UID_KEY, String(u.id));
  return { token: 'mock-token-' + u.id, user: publicUser(u) };
};

/** Kế hoạch kèm số ngày đếm ngược và % tiến độ — giống field server tính */
function withCountdown(p: Plan): Plan {
  return { ...clone(p), daysLeft: daysBetweenToday(p.weddingDate), progress: progressOf(p.id) };
}
const daysBetweenToday = (iso: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(iso + 'T00:00:00').getTime() - today.getTime()) / 86_400_000);
};
// % công việc đã xong của kế hoạch
function progressOf(planId: number) {
  const list = db.tasks.filter((t) => t.planId === planId);
  return list.length ? Math.round((100 * list.filter((t) => t.status === 'done').length) / list.length) : 0;
}

export const mockPlan = {
  async get() { await wait(); const p = db.plans[me().id]; return p ? withCountdown(p) : null; },
  async create(p: Omit<Plan, 'id'>) {
    await wait(400);
    const u = me();
    if (db.plans[u.id]) throw new ApiError('Mỗi tài khoản chỉ có 1 kế hoạch cưới.', 409);
    db.plans[u.id] = { ...p, id: newId() };
    return withCountdown(db.plans[u.id]);
  },
  async update(p: Partial<Plan>) {
    await wait();
    const u = me();
    if (!db.plans[u.id]) throw new ApiError('Bạn chưa tạo kế hoạch cưới.', 404);
    db.plans[u.id] = { ...db.plans[u.id], ...p, id: db.plans[u.id].id };
    return withCountdown(db.plans[u.id]);
  },
};

/** Kế hoạch của người đang đăng nhập (chưa có thì báo lỗi như API thật) */
function myPlanId() {
  const p = db.plans[me().id];
  if (!p) throw new ApiError('Bạn chưa tạo kế hoạch cưới.', 404);
  return p.id;
}
const strip = ({ planId: _p, ...t }: Task & { planId: number }): Task => t;
function findTask(id: number) {
  const t = db.tasks.find((x) => x.id === id && x.planId === myPlanId());
  if (!t) throw new ApiError('Không tìm thấy công việc.', 404);
  return t;
}

export const mockTask = {
  async list() { await wait(); const pid = myPlanId(); return db.tasks.filter((t) => t.planId === pid).map(strip); },
  async create(t: Omit<Task, 'id'>) {
    await wait();
    const x = { ...t, id: newId(), planId: myPlanId() };
    db.tasks.unshift(x);
    return strip(x);
  },
  async update(id: number, t: Partial<Omit<Task, 'id'>>) { await wait(150); const x = findTask(id); Object.assign(x, t); return strip(clone(x)); },
  async remove(id: number) { await wait(); findTask(id); db.tasks.splice(db.tasks.findIndex((k) => k.id === id), 1); },
};

export const mockAuth = {
  async login(email: string, password: string, role: Role) {
    await wait(400);
    const u = db.users.find((x) => x.email.toLowerCase() === email.toLowerCase());
    if (!u || u.password !== password) throw new ApiError('Email hoặc mật khẩu chưa đúng.', 401);
    if (u.status === 'locked') throw new ApiError('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.', 403);
    if (u.role !== role) throw new ApiError(role === 'admin' ? 'Tài khoản này không phải quản trị viên.' : 'Vui lòng đăng nhập ở cổng Quản trị viên.', 403);
    return signIn(u);
  },
  async register(fullName: string, email: string, password: string) {
    await wait(400);
    if (db.users.some((x) => x.email.toLowerCase() === email.toLowerCase())) throw new ApiError('Email này đã được đăng ký.', 409);
    const u = { id: newId(), fullName, email, password, role: 'couple' as const, status: 'active' as const };
    db.users.push(u);
    return signIn(u);
  },
  async me() { await wait(100); return publicUser(me()); },
  logout() { currentUserId = null; safeStorage.remove(UID_KEY); },
  async updateProfile(data: { fullName: string; email: string }) {
    await wait();
    const u = me();
    if (db.users.some((x) => x.id !== u.id && x.email.toLowerCase() === data.email.toLowerCase())) throw new ApiError('Email này đã được sử dụng.', 409);
    Object.assign(u, data);
    return publicUser(u);
  },
  async changePassword(current: string, next: string) {
    await wait();
    const u = me();
    if (u.password !== current) throw new ApiError('Mật khẩu hiện tại chưa đúng.', 400);
    if (next === current) throw new ApiError('Mật khẩu mới phải khác mật khẩu hiện tại.', 400);
    u.password = next;
    return { token: 'mock-token-' + u.id };
  },
};
