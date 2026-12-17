// Lớp gọi REST API của backend. Component KHÔNG gọi fetch trực tiếp mà đi qua các service.
const BASE = import.meta.env.VITE_API_BASE_URL || '/api';

/** true = dùng dữ liệu mẫu trong trình duyệt (services/mock), chưa cần backend */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

const TOKEN_KEY = 'wedmate_token';
// localStorage có thể bị chặn (chế độ ẩn danh...) nên luôn bọc try/catch
export const safeStorage = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* bỏ qua */ } },
  remove: (k: string) => { try { localStorage.removeItem(k); } catch { /* bỏ qua */ } },
};
export const tokenStore = {
  get: () => safeStorage.get(TOKEN_KEY),
  set: (t: string) => safeStorage.set(TOKEN_KEY, t),
  clear: () => safeStorage.remove(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message: string, public status: number, public data: Record<string, unknown> = {}) {
    super(message);
  }
}

export async function http<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.', 0);
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.message || 'Có lỗi xảy ra, vui lòng thử lại.', res.status, body);
  // Quy ước API của nhóm: { success, data, message } -> trả về phần data
  return (body && typeof body === 'object' && 'success' in body && 'data' in body ? body.data : body) as T;
}

export const get = <T>(p: string) => http<T>(p);
export const post = <T>(p: string, body?: unknown) => http<T>(p, { method: 'POST', body: JSON.stringify(body ?? {}) });
export const put = <T>(p: string, body?: unknown) => http<T>(p, { method: 'PUT', body: JSON.stringify(body ?? {}) });
export const patch = <T>(p: string, body?: unknown) => http<T>(p, { method: 'PATCH', body: JSON.stringify(body ?? {}) });
export const del = <T>(p: string) => http<T>(p, { method: 'DELETE' });
