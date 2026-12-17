// Tách khoảng giá dạng chữ (do admin nhập) thành 2 con số để lọc nhà cung cấp theo ngân sách.
//   "4,5 – 8,5 triệu ₫ / bàn"  -> { min: 4500000, max: 8500000 }
//   "từ 800 nghìn ₫"            -> { min: 800000,  max: 800000 }
//   "12.000.000 ₫"              -> { min: 12000000, max: 12000000 }
//   "Liên hệ"                   -> { min: null, max: null }
const UNITS = [
  [/tỷ|tỉ/i, 1e9],
  [/triệu|tr\b/i, 1e6],
  [/nghìn|ngàn|k\b/i, 1e3],
];

function toNumber(raw) {
  // "8,5" -> 8.5 ; "12.000.000" -> 12000000 ; "1.5" -> 1.5
  if (/^\d{1,3}(\.\d{3})+$/.test(raw)) return Number(raw.replace(/\./g, ''));
  return Number(raw.replace(',', '.'));
}

export function parsePriceRange(text) {
  if (typeof text !== 'string') return { min: null, max: null };
  const nums = (text.match(/\d+(?:[.,]\d+)*/g) || []).map(toNumber).filter((n) => Number.isFinite(n) && n > 0);
  if (!nums.length) return { min: null, max: null };
  const unit = UNITS.find(([re]) => re.test(text))?.[1] ?? 1;
  const values = nums.slice(0, 2).map((n) => Math.round(n < 1e5 ? n * unit : n));
  return { min: Math.min(...values), max: Math.max(...values) };
}
