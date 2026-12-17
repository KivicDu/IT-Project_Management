// /api/admin/* — xử lý: cổng quản trị: nhà cung cấp, danh mục dịch vụ, tài khoản.
// Controller: nhận req, kiểm tra dữ liệu, gọi database, trả kết quả.

import { one, query, withTransaction } from '../config/db.js';
import { asyncHandler } from '../middleware/auth.js';
import { vendorImageUpload } from '../middleware/security.js';
import { USER_COLS } from './authController.js';
import { attachPackages, CAT_COLS, VENDOR_COLS } from './vendorController.js';
import { parsePriceRange } from '../utils/price.js';
import * as v from '../utils/validate.js';

// Quản trị viên KHÔNG có route nào đọc khách mời, ngân sách hay hội thoại AI của cặp đôi.

/* ===================== Nhà cung cấp ===================== */
// GET /api/admin/vendors
export const listVendors = asyncHandler(async (_req, res) => {
  res.json(await attachPackages(await query(`SELECT ${VENDOR_COLS} FROM Vendors v ORDER BY v.Id`)));
});

async function parseVendor(b) {
  const vendor = {
    categoryId: v.int(b.categoryId, 'danh mục dịch vụ', { min: 1 }),
    name: v.text(b.name, 'tên nhà cung cấp', { max: 150 }),
    district: v.text(b.district, 'quận / huyện', { max: 50, required: false }),
    priceRange: v.text(b.priceRange, 'khoảng giá tham khảo', { max: 100 }),
    phone: v.text(b.phone, 'số điện thoại', { max: 20 }),
    email: v.email(b.email, { required: false }),
    address: v.text(b.address, 'địa chỉ', { max: 250 }),
    description: v.text(b.description, 'mô tả', { max: 1000, required: false }),
    image: v.text(b.image, 'đường dẫn ảnh', { max: 250, required: false }),
    visible: b.visible === false || b.visible === 0 || b.visible === 'false' ? 0 : 1,
  };
  // Tự tách khoảng giá chữ thành số để cặp đôi lọc theo ngân sách
  ({ min: vendor.minPrice, max: vendor.maxPrice } = parsePriceRange(vendor.priceRange));
  if (!(await one('SELECT Id FROM VendorCategories WHERE Id = @id', { id: vendor.categoryId }))) throw v.badRequest('Danh mục dịch vụ không tồn tại.');
  const packages = (Array.isArray(b.packages) ? b.packages : [])
    .filter((p) => p && (p.name || p.price))
    .slice(0, 20)
    .map((p) => ({ name: v.text(p.name, 'tên gói', { max: 100 }), price: v.text(p.price, 'giá gói', { max: 100 }) }));
  return { vendor, packages };
}

async function saveVendor(id, body) {
  const { vendor, packages } = await parseVendor(body);
  return withTransaction(async (tx) => {
    if (id) {
      await tx.query(
        `UPDATE Vendors SET CategoryId = @categoryId, Name = @name, District = @district, PriceRange = @priceRange,
           MinPrice = @minPrice, MaxPrice = @maxPrice, Phone = @phone,
           Email = @email, Address = @address, Description = @description, Image = @image, Visible = @visible WHERE Id = @id`,
        { id, ...vendor },
      );
      // Bảng giá: chỉ thay khi frontend gửi kèm "packages"
      if (Array.isArray(body.packages)) await tx.query('DELETE FROM VendorPackages WHERE VendorId = @id', { id });
      else return id;
    } else {
      id = (await tx.one(
        `INSERT INTO Vendors (CategoryId, Name, District, PriceRange, MinPrice, MaxPrice, Phone, Email, Address, Description, Image, Visible)
         OUTPUT INSERTED.Id AS id
         VALUES (@categoryId, @name, @district, @priceRange, @minPrice, @maxPrice, @phone, @email, @address, @description, @image, @visible)`,
        vendor,
      )).id;
    }
    for (const p of packages) await tx.query('INSERT INTO VendorPackages (VendorId, Name, Price) VALUES (@id, @name, @price)', { id, ...p });
    return id;
  });
}
const getVendor = async (id) => (await attachPackages([await one(`SELECT ${VENDOR_COLS} FROM Vendors v WHERE v.Id = @id`, { id })]))[0];

// POST /api/admin/vendors
export const createVendor = asyncHandler(async (req, res) => {
  res.status(201).json(await getVendor(await saveVendor(null, req.body)));
});

// PUT /api/admin/vendors/:id
export const updateVendor = asyncHandler(async (req, res) => {
  const id = v.idParam(req.params.id);
  if (!(await one('SELECT Id FROM Vendors WHERE Id = @id', { id }))) throw v.notFound('Không tìm thấy nhà cung cấp.');
  res.json(await getVendor(await saveVendor(id, req.body)));
});

// POST /api/admin/uploads  (multipart/form-data, field "image")  -> { url: "/uploads/vendors/..." }
export const uploadImage = (req, res, next) => vendorImageUpload(req, res, (err) => {
  if (err) return next(err.code === 'LIMIT_FILE_SIZE' ? new v.HttpError(400, 'Ảnh tối đa 3 MB.') : err);
  if (!req.file) return next(v.badRequest('Vui lòng chọn ảnh.'));
  res.status(201).json({ url: `/uploads/vendors/${req.file.filename}` });
});

/* ===================== Danh mục dịch vụ ===================== */
function parseCategory(b) {
  return {
    name: v.text(b.name, 'tên danh mục', { max: 50 }),
    description: v.text(b.description, 'mô tả', { max: 200, required: false }),
    active: b.active === false || b.active === 0 || b.active === 'false' ? 0 : 1,
  };
}
const getCategory = (id) => one(`SELECT ${CAT_COLS} FROM VendorCategories WHERE Id = @id`, { id });

// POST /api/admin/categories
export const createCategory = asyncHandler(async (req, res) => {
  const c = parseCategory(req.body);
  if (await one('SELECT Id FROM VendorCategories WHERE Name = @name', c)) throw v.conflict('Danh mục này đã tồn tại.');
  const row = await one('INSERT INTO VendorCategories (Name, Description, Active) OUTPUT INSERTED.Id AS id VALUES (@name, @description, @active)', c);
  res.status(201).json(await getCategory(row.id));
});

// PUT /api/admin/categories/:id
export const updateCategory = asyncHandler(async (req, res) => {
  const id = v.idParam(req.params.id);
  const cur = await getCategory(id);
  if (!cur) throw v.notFound('Không tìm thấy danh mục.');
  const c = parseCategory({ ...cur, ...req.body });
  if (await one('SELECT Id FROM VendorCategories WHERE Name = @name AND Id <> @id', { ...c, id })) throw v.conflict('Danh mục này đã tồn tại.');
  await query('UPDATE VendorCategories SET Name = @name, Description = @description, Active = @active WHERE Id = @id', { id, ...c });
  res.json(await getCategory(id));
});

// Chỉ xóa được danh mục chưa có nhà cung cấp
// DELETE /api/admin/categories/:id
export const removeCategory = asyncHandler(async (req, res) => {
  const id = v.idParam(req.params.id);
  if (await one('SELECT TOP 1 Id FROM Vendors WHERE CategoryId = @id', { id }))
    throw v.conflict('Chỉ xóa danh mục chưa có nhà cung cấp bên trong.');
  await query('DELETE FROM VendorCategories WHERE Id = @id', { id });
  res.status(204).end();
});

/* ===================== Tài khoản ===================== */
// GET /api/admin/users
export const listUsers = asyncHandler(async (_req, res) => {
  res.json(await query(`SELECT ${USER_COLS} FROM Users ORDER BY Id`));
});

// PATCH /api/admin/users/:id  { status: 'active' | 'locked' }  (không khóa được tài khoản quản trị)
export const setUserStatus = asyncHandler(async (req, res) => {
  const id = v.idParam(req.params.id);
  const status = v.oneOf(req.body.status, ['active', 'locked'], 'trạng thái');
  const user = await one('SELECT Role FROM Users WHERE Id = @id', { id });
  if (!user) throw v.notFound('Không tìm thấy tài khoản.');
  if (user.Role === 'admin') throw v.badRequest('Không thể khóa tài khoản quản trị viên.');
  await query('UPDATE Users SET Status = @status WHERE Id = @id', { status, id });
  res.json(await one(`SELECT ${USER_COLS} FROM Users WHERE Id = @id`, { id }));
});
