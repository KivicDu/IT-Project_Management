// Các hàm kiểm tra dữ liệu đầu vào dùng chung cho mọi route.
// Lỗi được ném ra dưới dạng HttpError -> middleware xử lý lỗi trả về JSON { message }.

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const badRequest = (msg) => new HttpError(400, msg);
export const notFound = (msg = 'Không tìm thấy dữ liệu.') => new HttpError(404, msg);
export const conflict = (msg) => new HttpError(409, msg);

export const TASK_STATUS = ['todo', 'doing', 'done'];
export const RSVP = ['pending', 'confirmed', 'declined'];
export const GUEST_GROUPS = ['Nhà trai', 'Nhà gái', 'Bạn bè'];

/** Chuỗi bắt buộc, cắt khoảng trắng, giới hạn độ dài */
export function text(value, label, { max = 200, required = true } = {}) {
  const s = typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();
  if (!s) {
    if (required) throw badRequest(`Vui lòng nhập ${label}.`);
    return null;
  }
  if (s.length > max) throw badRequest(`${capitalize(label)} tối đa ${max} ký tự.`);
  return s;
}

/** Ngày dạng yyyy-mm-dd hợp lệ */
export function date(value, label, { required = true } = {}) {
  if (!value) {
    if (required) throw badRequest(`Vui lòng chọn ${label}.`);
    return null;
  }
  const s = String(value).slice(0, 10);
  const d = new Date(s + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s)
    throw badRequest(`${capitalize(label)} không hợp lệ.`);
  return s;
}

/** Số nguyên trong khoảng [min, max] */
export function int(value, label, { min = 0, max = 1e13, required = true } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw badRequest(`Vui lòng nhập ${label}.`);
    return null;
  }
  const n = Number(value);
  if (!Number.isInteger(n)) throw badRequest(`${capitalize(label)} phải là số nguyên.`);
  if (n < min) throw badRequest(min === 0 ? `${capitalize(label)} phải lớn hơn hoặc bằng 0.` : `${capitalize(label)} phải từ ${min} trở lên.`);
  if (n > max) throw badRequest(`${capitalize(label)} tối đa ${max}.`);
  return n;
}

/** Giá trị nằm trong danh sách cho phép */
export function oneOf(value, list, label) {
  if (!list.includes(value)) throw badRequest(`${capitalize(label)} không hợp lệ.`);
  return value;
}

export const isEmail = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 150;
export function email(value, { required = true } = {}) {
  if (!value) {
    if (required) throw badRequest('Vui lòng nhập email.');
    return null;
  }
  const e = String(value).trim().toLowerCase();
  if (!isEmail(e)) throw badRequest('Địa chỉ email chưa đúng định dạng.');
  return e;
}

export const isStrongPassword = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 100 && /[a-zA-Z]/.test(p) && /\d/.test(p);
export function password(value) {
  if (!isStrongPassword(value)) throw badRequest('Mật khẩu ít nhất 8 ký tự, bao gồm chữ và số.');
  return value;
}

/** Id lấy từ URL (:id) */
export function idParam(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw notFound();
  return n;
}

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Chuỗi tìm kiếm cho LIKE: thoát các ký tự đặc biệt %, _, [ để người dùng gõ gì tìm đúng chữ đó */
export function likePattern(value, max = 100) {
  const s = typeof value === 'string' ? value.trim().slice(0, max) : '';
  return s ? `%${s.replace(/[\\%_[]/g, (c) => `\\${c}`)}%` : null;
}

/** Tham số lọc tùy chọn trên URL (?status=...): rỗng thì bỏ qua, có thì phải nằm trong danh sách */
export function optionalOneOf(value, list, label) {
  if (value === undefined || value === null || value === '') return null;
  return oneOf(String(value), list, label);
}
