// Đăng ký, đăng nhập (JWT), đăng xuất — API /api/auth/* (BKHNK-72)
// Hồ sơ cá nhân, đổi mật khẩu — API /api/users/me* (BKHNK-73)
import { USE_MOCK, get, post, put, tokenStore } from './http';
import { mockAuth } from './mock/store';
import type { AuthResult, Role, User } from '../types';

const saveToken = (r: AuthResult) => { tokenStore.set(r.token); return r; };

export const authService = {
  login: (email: string, password: string, role: Role) =>
    (USE_MOCK ? mockAuth.login(email, password, role) : post<AuthResult>('/auth/login', { email, password, role })).then(saveToken),
  register: (fullName: string, email: string, password: string) =>
    (USE_MOCK ? mockAuth.register(fullName, email, password) : post<AuthResult>('/auth/register', { fullName, email, password })).then(saveToken),
  me: () => (USE_MOCK ? mockAuth.me() : get<User>('/auth/me')),
  // Gọi API để server thu hồi token, rồi xóa token ở trình duyệt (mất mạng vẫn đăng xuất được)
  logout: async () => {
    if (USE_MOCK) mockAuth.logout();
    else await post<void>('/auth/logout').catch(() => {});
    tokenStore.clear();
  },
  updateProfile: (d: { fullName: string; email: string }) => (USE_MOCK ? mockAuth.updateProfile(d) : put<User>('/users/me', d)),
  // Server trả token mới (token cũ ở mọi thiết bị đã mất hiệu lực) -> lưu lại để không bị đăng xuất
  changePassword: (currentPassword: string, newPassword: string) =>
    (USE_MOCK ? mockAuth.changePassword(currentPassword, newPassword) : put<{ token: string }>('/users/me/password', { currentPassword, newPassword }))
      .then((r) => { tokenStore.set(r.token); }),
};
