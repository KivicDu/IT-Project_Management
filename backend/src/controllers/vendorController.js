// /api/vendor-categories, /api/vendors — xử lý: danh bạ nhà cung cấp cho cặp đôi
// Controller: nhận req, kiểm tra dữ liệu, gọi database, trả kết quả.

import { one, query } from '../config/db.js';
import { asyncHandler } from '../middleware/auth.js';
import * as v from '../utils/validate.js';

export const VENDOR_COLS = `v.Id AS id, v.CategoryId AS categoryId, v.Name AS name, ISNULL(v.District, '') AS district,
  v.PriceRange AS priceRange, v.MinPrice AS minPrice, v.MaxPrice AS maxPrice, v.Phone AS phone, ISNULL(v.Email, '') AS email, v.Address AS address,
  ISNULL(v.Description, '') AS description, v.Image AS image, v.Visible AS visible`;
export const CAT_COLS = `Id AS id, Name AS name, ISNULL(Description, '') AS description, Active AS active`;

/** Gắn bảng giá (packages) vào danh sách nhà cung cấp bằng 1 câu truy vấn */
export async function attachPackages(vendors) {
  if (!vendors.length) return vendors;
  const ids = vendors.map((x) => x.id);
  const params = Object.fromEntries(ids.map((id, i) => [`v${i}`, id]));
  const rows = await query(
    `SELECT VendorId, Name AS name, Price AS price FROM VendorPackages
     WHERE VendorId IN (${ids.map((_, i) => `@v${i}`).join(', ')}) ORDER BY Id`,
    params,
  );
  for (const vendor of vendors) vendor.packages = rows.filter((p) => p.VendorId === vendor.id).map(({ name, price }) => ({ name, price }));
  return vendors;
}

// Danh mục dịch vụ (cặp đôi chỉ dùng danh mục đang hoạt động; admin dùng để chọn khi thêm nhà cung cấp)
// GET /api/vendor-categories
export const listCategories = asyncHandler(async (_req, res) => {
  res.json(await query(`SELECT ${CAT_COLS} FROM VendorCategories ORDER BY Id`));
});

// Chỉ trả về nhà cung cấp đang hiển thị và thuộc danh mục đang hoạt động
const VISIBLE = `v.Visible = 1 AND EXISTS (SELECT 1 FROM VendorCategories c WHERE c.Id = v.CategoryId AND c.Active = 1)`;

/**
 * Đọc bộ lọc nhà cung cấp từ URL. Dùng chung cho trang Nhà cung cấp và ngữ cảnh AI.
 *   q         tìm trong tên, mô tả, quận
 *   category  id danh mục dịch vụ
 *   district  quận / huyện
 *   minPrice  khoảng giá của nhà cung cấp phải có phần >= minPrice
 *   maxPrice  giá khởi điểm của nhà cung cấp <= maxPrice (vừa túi tiền)
 *   saved=1   chỉ nhà cung cấp đã lưu (♡)
 */
export function parseVendorFilter(qs = {}) {
  const f = {
    q: v.likePattern(qs.q),
    category: qs.category ? v.int(qs.category, 'danh mục', { min: 1 }) : null,
    district: v.text(qs.district, 'quận / huyện', { max: 50, required: false }),
    minPrice: v.int(qs.minPrice, 'giá từ', { required: false }),
    maxPrice: v.int(qs.maxPrice, 'giá đến', { required: false }),
    saved: qs.saved === '1' || qs.saved === 'true',
  };
  if (f.minPrice != null && f.maxPrice != null && f.minPrice > f.maxPrice) throw v.badRequest('Giá từ phải nhỏ hơn hoặc bằng giá đến.');
  return f;
}

export function vendorWhere(f) {
  const where = [VISIBLE];
  if (f.q) where.push("(v.Name LIKE @q ESCAPE '\\' OR v.Description LIKE @q ESCAPE '\\' OR v.District LIKE @q ESCAPE '\\')");
  if (f.category) where.push('v.CategoryId = @category');
  if (f.district) where.push('v.District = @district');
  // Nhà cung cấp chưa tách được giá ("Liên hệ") vẫn hiện để không bỏ sót
  if (f.minPrice != null) where.push('(v.MaxPrice IS NULL OR v.MaxPrice >= @minPrice)');
  if (f.maxPrice != null) where.push('(v.MinPrice IS NULL OR v.MinPrice <= @maxPrice)');
  if (f.saved) where.push('EXISTS (SELECT 1 FROM SavedVendors s WHERE s.VendorId = v.Id AND s.UserId = @uid)');
  return where.join(' AND ');
}

// GET /api/vendors?q=&category=&district=&minPrice=&maxPrice=&saved=1
export const list = asyncHandler(async (req, res) => {
  const f = parseVendorFilter(req.query);
  res.json(await query(`SELECT ${VENDOR_COLS} FROM Vendors v WHERE ${vendorWhere(f)} ORDER BY v.Id`, { ...f, uid: req.user.id }));
});

// Id các nhà cung cấp cặp đôi đã lưu (♡)
// GET /api/vendors/saved
export const savedIds = asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT s.VendorId FROM SavedVendors s JOIN Vendors v ON v.Id = s.VendorId WHERE s.UserId = @uid AND ${VISIBLE}`,
    { uid: req.user.id },
  );
  res.json(rows.map((row) => row.VendorId));
});

// GET /api/vendors/:id
export const detail = asyncHandler(async (req, res) => {
  const vendor = await one(`SELECT ${VENDOR_COLS} FROM Vendors v WHERE v.Id = @id AND ${VISIBLE}`, { id: v.idParam(req.params.id) });
  if (!vendor) throw v.notFound('Thông tin không còn hiển thị');
  res.json((await attachPackages([vendor]))[0]);
});

// POST /api/vendors/:id/save — bấm lần 1 lưu, bấm lần 2 bỏ lưu  -> { saved }
export const toggleSave = asyncHandler(async (req, res) => {
  const p = { uid: req.user.id, vid: v.idParam(req.params.id) };
  if (!(await one('SELECT Id FROM Vendors WHERE Id = @vid', p))) throw v.notFound('Không tìm thấy nhà cung cấp.');
  if (await one('SELECT 1 AS found FROM SavedVendors WHERE UserId = @uid AND VendorId = @vid', p)) {
    await query('DELETE FROM SavedVendors WHERE UserId = @uid AND VendorId = @vid', p);
    return res.json({ saved: false });
  }
  await query('INSERT INTO SavedVendors (UserId, VendorId) VALUES (@uid, @vid)', p);
  res.json({ saved: true });
});
