// Hàm định dạng dùng chung: tiền VND, ngày tháng kiểu Việt Nam, ghép class Tailwind
export const formatVND = (n: number) =>
  new Intl.NumberFormat('vi-VN').format(Math.round(n)) + ' ₫';

/** 300000000 -> "300 triệu" */
export const formatMillions = (n: number) =>
  `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(n / 1_000_000)} triệu`;

/** yyyy-mm-dd -> dd.mm.yyyy */
export const formatDate = (iso: string) => {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
};

/** yyyy-mm-dd -> "20 tháng 02, 2027" */
export const formatLongDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${Number(d)} tháng ${m}, ${y}`;
};

export const daysUntil = (iso: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(iso + 'T00:00:00');
  return Math.max(0, Math.round((target.getTime() - today.getTime()) / 86_400_000));
};

const WEEKDAYS = ['CHỦ NHẬT', 'THỨ HAI', 'THỨ BA', 'THỨ TƯ', 'THỨ NĂM', 'THỨ SÁU', 'THỨ BẢY'];
export const todayLabel = () => {
  const d = new Date();
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} THÁNG ${d.getMonth() + 1}, ${d.getFullYear()}`;
};

/** Lấy tên gọi (chữ cuối) từ họ tên: "Nguyễn Thảo Linh" -> "Linh" */
export const firstName = (full: string) => full.trim().split(/\s+/).pop() ?? full;

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Ngày hôm nay (giờ máy người dùng) dạng yyyy-mm-dd, cộng thêm n ngày */
export const isoDate = (addDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + addDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
