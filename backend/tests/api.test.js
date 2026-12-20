// Kiểm thử toàn bộ API với SQL Server thật:  npm test
// Yêu cầu: .env đã cấu hình DB, đã chạy schema.sql và `npm run seed`.
// Script tự tạo dữ liệu tạm rồi dọn sạch, không làm hỏng dữ liệu mẫu.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { closePool, query } from '../src/config/db.js';

process.env.JWT_SECRET ||= 'test-secret';
process.env.NODE_ENV = 'test'; // nới giới hạn số lần gọi khi kiểm thử
const TEST_EMAIL = `test-${Date.now()}@wedmate.test`;
let server, base, coupleToken, adminToken, newToken;

async function api(method, path, { token, body, raw } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: raw ?? (body ? JSON.stringify(body) : undefined),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  return { status: res.status, data };
}

/** Ngày theo giờ của SQL Server (dời n ngày), dạng yyyy-mm-dd */
const dbDate = async (n) => (await query('SELECT CONVERT(VARCHAR(10), DATEADD(DAY, @n, GETDATE()), 23) AS d', { n }))[0].d;

before(async () => {
  const { app } = await import('../src/app.js');
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

after(async () => {
  // Dọn dữ liệu tạm do bài kiểm thử tạo ra
  await query("DELETE FROM VendorPackages WHERE VendorId IN (SELECT Id FROM Vendors WHERE Name LIKE N'[[]TEST]%')").catch(() => {});
  await query("DELETE FROM Vendors WHERE Name LIKE N'[[]TEST]%'").catch(() => {});
  await query("DELETE FROM VendorCategories WHERE Name LIKE N'[[]TEST]%'").catch(() => {});
  await query('DELETE FROM Users WHERE Email LIKE @pattern', { pattern: 'test-%@wedmate.test' }).catch(() => {});
  server.close();
  await closePool();
});

describe('Hệ thống', () => {
  test('health: kết nối được database', async () => {
    const r = await api('GET', '/health');
    assert.equal(r.status, 200, 'Không kết nối được SQL Server — kiểm tra file .env');
    assert.equal(r.data.db, 'connected');
  });
  test('route không tồn tại trả 404', async () => {
    assert.equal((await api('GET', '/khong-co')).status, 404);
  });
  test('JSON sai định dạng trả 400', async () => {
    const res = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{abc' });
    assert.equal(res.status, 400);
  });
});

describe('Tài khoản', () => {
  test('đăng nhập sai mật khẩu', async () => {
    assert.equal((await api('POST', '/auth/login', { body: { email: 'linh.nguyen@example.com', password: 'sai', role: 'couple' } })).status, 401);
  });
  test('đăng nhập cặp đôi (dữ liệu seed)', async () => {
    const r = await api('POST', '/auth/login', { body: { email: 'linh.nguyen@example.com', password: 'linh1234', role: 'couple' } });
    assert.equal(r.status, 200, 'Chưa chạy `npm run seed`?');
    assert.ok(r.data.token);
    coupleToken = r.data.token;
  });
  test('đăng nhập admin, sai cổng thì bị chặn', async () => {
    assert.equal((await api('POST', '/auth/login', { body: { email: 'admin@wedmate.example', password: 'admin123', role: 'couple' } })).status, 403);
    const r = await api('POST', '/auth/login', { body: { email: 'admin@wedmate.example', password: 'admin123', role: 'admin' } });
    assert.equal(r.status, 200);
    adminToken = r.data.token;
  });
  test('tài khoản bị khóa không đăng nhập được', async () => {
    assert.equal((await api('POST', '/auth/login', { body: { email: 'huy.pham@example.com', password: 'huy12345', role: 'couple' } })).status, 403);
  });
  test('đăng ký: kiểm tra dữ liệu và email trùng', async () => {
    assert.equal((await api('POST', '/auth/register', { body: { fullName: 'A', email: 'sai-email', password: 'abc12345' } })).status, 400);
    assert.equal((await api('POST', '/auth/register', { body: { fullName: 'A', email: TEST_EMAIL, password: 'ngan' } })).status, 400);
    const r = await api('POST', '/auth/register', { body: { fullName: 'Người Kiểm Thử', email: TEST_EMAIL, password: 'test1234' } });
    assert.equal(r.status, 201);
    newToken = r.data.token;
    assert.equal((await api('POST', '/auth/register', { body: { fullName: 'B', email: TEST_EMAIL, password: 'test1234' } })).status, 409);
  });
});

describe('Hồ sơ cá nhân và đổi mật khẩu', () => {
  test('xem hồ sơ', async () => {
    assert.equal((await api('GET', '/users/me')).status, 401);
    const me = await api('GET', '/users/me', { token: newToken });
    assert.equal(me.status, 200);
    assert.equal(me.data.email, TEST_EMAIL);
    assert.equal(me.data.role, 'couple');
    assert.equal(me.data.PasswordHash, undefined, 'không trả mật khẩu');
    assert.equal(me.data.passwordHash, undefined);
  });
  test('cập nhật hồ sơ: kiểm tra dữ liệu, không tự nâng quyền được', async () => {
    assert.equal((await api('PUT', '/users/me', { token: newToken, body: { fullName: '', email: TEST_EMAIL } })).status, 400);
    assert.equal((await api('PUT', '/users/me', { token: newToken, body: { fullName: 'A', email: 'sai' } })).status, 400);
    assert.equal((await api('PUT', '/users/me', { token: newToken, body: { fullName: 'A', email: 'linh.nguyen@example.com' } })).status, 409);
    const up = await api('PUT', '/users/me', { token: newToken, body: { fullName: 'Người Kiểm Thử 2', email: TEST_EMAIL.toUpperCase(), role: 'admin', status: 'active' } });
    assert.equal(up.status, 200);
    assert.equal(up.data.fullName, 'Người Kiểm Thử 2');
    assert.equal(up.data.email, TEST_EMAIL, 'email được chuẩn hóa chữ thường');
    assert.equal(up.data.role, 'couple', 'gửi role=admin cũng không đổi được vai trò');
    assert.equal((await api('GET', '/admin/users', { token: newToken })).status, 403);
  });
  test('đổi mật khẩu: sai mật khẩu cũ, mật khẩu yếu, trùng mật khẩu cũ', async () => {
    const pw = (currentPassword, newPassword) => api('PUT', '/users/me/password', { token: newToken, body: { currentPassword, newPassword } });
    assert.equal((await pw('sai', 'moi12345')).status, 400);
    assert.equal((await pw('test1234', 'ngan')).status, 400);
    assert.equal((await pw('test1234', 'test1234')).status, 400);
  });
  test('đổi mật khẩu thành công: token cũ ở mọi thiết bị mất hiệu lực, nhận token mới', async () => {
    const other = (await api('POST', '/auth/login', { body: { email: TEST_EMAIL, password: 'test1234', role: 'couple' } })).data.token;
    await new Promise((r) => setTimeout(r, 1100)); // để token mới có iat khác giây
    const r = await api('PUT', '/users/me/password', { token: newToken, body: { currentPassword: 'test1234', newPassword: 'moi12345' } });
    assert.equal(r.status, 200);
    assert.ok(r.data.token);
    assert.equal((await api('GET', '/users/me', { token: newToken })).status, 401, 'token cũ của thiết bị đang dùng');
    assert.equal((await api('GET', '/users/me', { token: other })).status, 401, 'token ở thiết bị khác');
    newToken = r.data.token;
    assert.equal((await api('GET', '/users/me', { token: newToken })).status, 200, 'token mới dùng được');
    assert.equal((await api('POST', '/auth/login', { body: { email: TEST_EMAIL, password: 'test1234', role: 'couple' } })).status, 401, 'mật khẩu cũ');
    assert.equal((await api('POST', '/auth/login', { body: { email: TEST_EMAIL, password: 'moi12345', role: 'couple' } })).status, 200, 'mật khẩu mới');
  });
});

describe('Đăng xuất', () => {
  test('đăng xuất thu hồi token: dùng lại token cũ bị từ chối, token khác vẫn dùng được', async () => {
    const a = (await api('POST', '/auth/login', { body: { email: TEST_EMAIL, password: 'moi12345', role: 'couple' } })).data.token;
    const b = (await api('POST', '/auth/login', { body: { email: TEST_EMAIL, password: 'moi12345', role: 'couple' } })).data.token;
    assert.notEqual(a, b, 'mỗi lần đăng nhập có jti riêng');
    assert.equal((await api('POST', '/auth/logout', { token: a })).status, 204);
    assert.equal((await api('GET', '/auth/me', { token: a })).status, 401, 'token đã đăng xuất');
    assert.equal((await api('POST', '/auth/logout', { token: a })).status, 401);
    assert.equal((await api('GET', '/auth/me', { token: b })).status, 200, 'phiên ở thiết bị khác không bị ảnh hưởng');
  });
  test('token sai chữ ký hoặc không có token bị từ chối', async () => {
    assert.equal((await api('GET', '/auth/me', { token: newToken.slice(0, -2) + 'xx' })).status, 401);
    assert.equal((await api('POST', '/auth/logout')).status, 401);
  });
  test('mật khẩu lưu trong DB là chuỗi bcrypt, không phải mật khẩu gốc', async () => {
    const row = (await query('SELECT PasswordHash FROM Users WHERE Email = @email', { email: TEST_EMAIL }))[0];
    assert.match(row.PasswordHash, /^\$2[aby]\$10\$.{53}$/);
    assert.ok(!row.PasswordHash.includes('moi12345'));
  });
});

describe('Kế hoạch (tài khoản mới)', () => {
  test('chưa có kế hoạch -> null, các trang khác báo 404', async () => {
    assert.equal((await api('GET', '/plan', { token: newToken })).data, null);
    assert.equal((await api('GET', '/tasks', { token: newToken })).status, 404);
  });
  test('tạo kế hoạch: kiểm tra dữ liệu, chỉ 1 kế hoạch', async () => {
    const bad = { name: 'KH', brideName: 'A', groomName: 'B', weddingDate: '2027-02-30', budget: 1 };
    assert.equal((await api('POST', '/plan', { token: newToken, body: bad })).status, 400);
    assert.equal((await api('POST', '/plan', { token: newToken, body: { ...bad, weddingDate: '2027-02-20', budget: -5 } })).status, 400);
    const r = await api('POST', '/plan', { token: newToken, body: { ...bad, weddingDate: '2027-02-20', budget: 100000000 } });
    assert.equal(r.status, 201);
    assert.equal(r.data.weddingDate, '2027-02-20');
    assert.equal((await api('POST', '/plan', { token: newToken, body: { ...bad, weddingDate: '2027-02-20' } })).status, 409);
    const cats = await api('GET', '/budget/categories', { token: newToken });
    assert.equal(cats.data.length, 4, 'phải có 4 danh mục ngân sách mặc định');
  });
  test('sửa kế hoạch', async () => {
    const r = await api('PUT', '/plan', { token: newToken, body: { budget: 200000000 } });
    assert.equal(r.data.budget, 200000000);
  });
  test('kế hoạch trả kèm đếm ngược ngày cưới và % tiến độ', async () => {
    const wedding = await dbDate(30);
    const r = await api('PUT', '/plan', { token: newToken, body: { weddingDate: wedding } });
    assert.equal(r.data.daysLeft, 30);
    assert.equal(r.data.progress, 0, 'chưa có công việc -> 0%');
    const seed = await api('GET', '/plan', { token: coupleToken });
    assert.equal(typeof seed.data.daysLeft, 'number');
    assert.ok(seed.data.progress >= 0 && seed.data.progress <= 100);
  });
});

describe('Công việc', () => {
  let id;
  test('danh sách seed có 40 việc', async () => {
    const r = await api('GET', '/tasks', { token: coupleToken });
    assert.equal(r.status, 200);
    assert.equal(r.data.length, 40);
  });
  test('thêm / sửa / xóa', async () => {
    assert.equal((await api('POST', '/tasks', { token: newToken, body: { title: 'X', dueDate: '2026-12-01', status: 'abc' } })).status, 400);
    const c = await api('POST', '/tasks', { token: newToken, body: { title: 'Đặt bánh cưới', category: 'Khác', dueDate: '2026-12-20' } });
    assert.equal(c.status, 201);
    assert.equal(c.data.status, 'todo');
    id = c.data.id;
    const u = await api('PUT', `/tasks/${id}`, { token: newToken, body: { status: 'done' } });
    assert.equal(u.data.status, 'done');
    assert.equal(u.data.title, 'Đặt bánh cưới');
    assert.equal((await api('PUT', `/tasks/${id}`, { token: coupleToken, body: { status: 'todo' } })).status, 404, 'không sửa được việc của người khác');
    assert.equal((await api('DELETE', `/tasks/${id}`, { token: newToken })).status, 204);
  });
  test('bộ lọc: trạng thái, danh mục, hạn chót, từ khóa', async () => {
    const all = (await api('GET', '/tasks', { token: coupleToken })).data;
    const today = await dbDate(0);
    const done = await api('GET', '/tasks?status=done', { token: coupleToken });
    assert.equal(done.data.length, all.filter((t) => t.status === 'done').length);
    const cat = await api('GET', `/tasks?category=${encodeURIComponent('Nhà hàng')}`, { token: coupleToken });
    assert.ok(cat.data.length > 0 && cat.data.every((t) => t.category === 'Nhà hàng'));
    const overdue = await api('GET', '/tasks?due=overdue', { token: coupleToken });
    assert.equal(overdue.data.length, all.filter((t) => t.status !== 'done' && t.dueDate < today).length);
    assert.ok(overdue.data.every((t) => t.status !== 'done' && t.dueDate < today));
    const q = await api('GET', `/tasks?q=${encodeURIComponent('thiệp')}`, { token: coupleToken });
    assert.ok(q.data.length > 0 && q.data.every((t) => t.title.toLowerCase().includes('thiệp')));
    assert.equal((await api('GET', '/tasks?q=%25%25%25', { token: coupleToken })).data.length, 0, 'ký tự % được tìm đúng chữ, không phải "mọi thứ"');
    assert.equal((await api('GET', '/tasks?status=abc', { token: coupleToken })).status, 400);
    assert.equal((await api('GET', '/tasks?due=abc', { token: coupleToken })).status, 400);
  });
});

describe('Khách mời và bàn tiệc', () => {
  test('seed có 240 khách, 24 bàn', async () => {
    assert.equal((await api('GET', '/guests', { token: coupleToken })).data.length, 240);
    assert.equal((await api('GET', '/tables', { token: coupleToken })).data.length, 24);
  });
  test('thêm khách, đổi RSVP, xếp bàn, bàn đầy, xóa bàn', async () => {
    const g = await api('POST', '/guests', { token: newToken, body: { fullName: 'Khách A', group: 'Nhà gái', companions: 2 } });
    assert.equal(g.status, 201);
    assert.equal(g.data.rsvp, 'pending');
    const t = await api('POST', '/tables', { token: newToken, body: { number: 1, capacity: 3 } });
    assert.equal(t.status, 201);
    assert.equal((await api('POST', '/tables', { token: newToken, body: { number: 1 } })).status, 409, 'trùng số bàn');

    // Chưa xác nhận thì không xếp bàn được (tableId bị bỏ)
    let u = await api('PUT', `/guests/${g.data.id}`, { token: newToken, body: { tableId: t.data.id } });
    assert.equal(u.data.tableId, null);
    u = await api('PUT', `/guests/${g.data.id}`, { token: newToken, body: { rsvp: 'confirmed', tableId: t.data.id } });
    assert.equal(u.data.tableId, t.data.id);

    const g2 = await api('POST', '/guests', { token: newToken, body: { fullName: 'Khách B', rsvp: 'confirmed' } });
    assert.equal((await api('PUT', `/guests/${g2.data.id}`, { token: newToken, body: { tableId: t.data.id } })).status, 400, 'bàn 3 chỗ đã đủ');

    assert.equal((await api('DELETE', `/tables/${t.data.id}`, { token: newToken })).status, 204);
    const moved = (await api('GET', '/guests', { token: newToken })).data.find((x) => x.id === g.data.id);
    assert.equal(moved.tableId, null, 'khách trở về chưa xếp chỗ');
  });
  test('tìm kiếm, lọc theo nhóm và RSVP', async () => {
    const all = (await api('GET', '/guests', { token: coupleToken })).data;
    const brideSide = await api('GET', `/guests?group=${encodeURIComponent('Nhà gái')}`, { token: coupleToken });
    assert.equal(brideSide.data.length, all.filter((g) => g.group === 'Nhà gái').length);
    const confirmed = await api('GET', '/guests?rsvp=confirmed', { token: coupleToken });
    assert.ok(confirmed.data.every((g) => g.rsvp === 'confirmed'));
    const byName = await api('GET', `/guests?q=${encodeURIComponent('Nguyễn Văn An')}`, { token: coupleToken });
    assert.ok(byName.data.some((g) => g.fullName === 'Nguyễn Văn An'));
    const byPhone = await api('GET', `/guests?q=${encodeURIComponent('0901 234')}`, { token: coupleToken });
    assert.ok(byPhone.data.some((g) => g.phone === '0901 234 567'));
    assert.equal((await api('GET', '/guests?group=abc', { token: coupleToken })).status, 400);
  });
  test('thống kê RSVP theo nhóm nhà trai / nhà gái / bạn bè', async () => {
    const all = (await api('GET', '/guests', { token: coupleToken })).data;
    const s = (await api('GET', '/guests/stats', { token: coupleToken })).data;
    assert.equal(s.total, 240);
    assert.equal(s.confirmed, all.filter((g) => g.rsvp === 'confirmed').length);
    assert.equal(s.attendees, all.filter((g) => g.rsvp === 'confirmed').reduce((n, g) => n + 1 + g.companions, 0));
    assert.deepEqual(s.byGroup.map((g) => g.group), ['Nhà trai', 'Nhà gái', 'Bạn bè']);
    assert.equal(s.byGroup.reduce((n, g) => n + g.total, 0), s.total);
    assert.equal(s.confirmed + s.pending + s.declined, s.total);
  });
  test('nhập danh sách bỏ qua dòng lỗi', async () => {
    const r = await api('POST', '/guests/import', { token: newToken, body: { guests: [
      { fullName: 'Nhập 1', phone: '0900', group: 'Bạn bè', companions: 1 }, { fullName: '' }, { fullName: 'Nhập 2', group: 'Sai nhóm' },
    ] } });
    assert.equal(r.status, 201);
    assert.deepEqual(r.data, { count: 1, skipped: 2 });
  });
});

describe('Ngân sách', () => {
  test('seed: đã chi 186 triệu', async () => {
    const r = await api('GET', '/budget/expenses', { token: coupleToken });
    assert.equal(r.data.reduce((s, e) => s + e.amount, 0), 186000000);
  });
  test('khoản chi: danh mục phải thuộc kế hoạch của mình', async () => {
    const seedCats = (await api('GET', '/budget/categories', { token: coupleToken })).data;
    const r = await api('POST', '/budget/expenses', { token: newToken, body: { name: 'X', categoryId: seedCats[0].id, date: '2026-12-01', amount: 1000 } });
    assert.equal(r.status, 400);
  });
  test('thêm / sửa khoản chi, không xóa được danh mục đang có khoản chi', async () => {
    const cat = await api('POST', '/budget/categories', { token: newToken, body: { name: 'Trăng mật' } });
    assert.equal(cat.status, 201);
    const e = await api('POST', '/budget/expenses', { token: newToken, body: { name: 'Vé máy bay', categoryId: cat.data.id, date: '2026-12-01', amount: 15000000 } });
    assert.equal(e.status, 201);
    assert.equal(e.data.amount, 15000000);
    assert.equal((await api('PUT', `/budget/expenses/${e.data.id}`, { token: newToken, body: { amount: 0 } })).status, 400);
    assert.equal((await api('DELETE', `/budget/categories/${cat.data.id}`, { token: newToken })).status, 409);
    assert.equal((await api('DELETE', `/budget/expenses/${e.data.id}`, { token: newToken })).status, 204);
    assert.equal((await api('DELETE', `/budget/categories/${cat.data.id}`, { token: newToken })).status, 204);
  });
  test('seed: tổng kết ngân sách, dự toán từng danh mục', async () => {
    const s = (await api('GET', '/budget/summary', { token: coupleToken })).data;
    assert.equal(s.budget, 300000000);
    assert.equal(s.spent, 186000000);
    assert.equal(s.remaining, 114000000);
    assert.equal(s.planned, 300000000);
    assert.equal(s.overBudget, false);
    const restaurant = s.categories.find((c) => c.name === 'Nhà hàng');
    assert.deepEqual([restaurant.planned, restaurant.spent, restaurant.remaining, restaurant.over], [150000000, 126000000, 24000000, false]);
  });
  test('đặt dự toán danh mục, cảnh báo vượt dự toán và vượt ngân sách', async () => {
    const cats = (await api('GET', '/budget/categories', { token: newToken })).data;
    assert.equal(cats[0].planned, 0, 'danh mục mặc định chưa có dự toán');
    assert.equal((await api('PUT', `/budget/categories/${cats[0].id}`, { token: newToken, body: { planned: -1 } })).status, 400);
    assert.equal((await api('PUT', `/budget/categories/${cats[0].id}`, { token: newToken, body: { name: cats[1].name } })).status, 409, 'trùng tên danh mục');
    const u = await api('PUT', `/budget/categories/${cats[0].id}`, { token: newToken, body: { planned: 10000000 } });
    assert.equal(u.data.planned, 10000000);
    assert.equal(u.data.name, cats[0].name);

    const e = await api('POST', '/budget/expenses', { token: newToken, body: { name: 'Cọc', categoryId: cats[0].id, date: '2026-12-01', amount: 12000000 } });
    let s = (await api('GET', '/budget/summary', { token: newToken })).data;
    const c0 = s.categories.find((c) => c.id === cats[0].id);
    assert.deepEqual([c0.spent, c0.remaining, c0.over], [12000000, -2000000, true]);
    assert.equal(s.overCategories, 1);
    assert.equal(s.overBudget, false);
    assert.equal(s.remaining, 188000000);

    await api('PUT', `/budget/expenses/${e.data.id}`, { token: newToken, body: { amount: 250000000 } });
    s = (await api('GET', '/budget/summary', { token: newToken })).data;
    assert.equal(s.overBudget, true);
    assert.equal(s.remaining, -50000000);
  });
});

describe('Nhà cung cấp và admin', () => {
  let catId, vendorId;
  test('cặp đôi chỉ thấy nhà cung cấp đang hiển thị', async () => {
    const r = await api('GET', '/vendors', { token: coupleToken });
    assert.ok(r.data.length > 0);
    assert.ok(r.data.every((v) => v.visible === true));
    const detail = await api('GET', `/vendors/${r.data[0].id}`, { token: coupleToken });
    assert.ok(Array.isArray(detail.data.packages));
  });
  test('lưu / bỏ lưu yêu thích', async () => {
    const id = (await api('GET', '/vendors', { token: newToken })).data[0].id;
    assert.equal((await api('POST', `/vendors/${id}/save`, { token: newToken })).data.saved, true);
    assert.deepEqual((await api('GET', '/vendors/saved', { token: newToken })).data, [id]);
    assert.equal((await api('POST', `/vendors/${id}/save`, { token: newToken })).data.saved, false);
  });
  test('lọc theo từ khóa, danh mục, khoảng giá; chỉ nhà cung cấp đã lưu', async () => {
    const all = (await api('GET', '/vendors', { token: coupleToken })).data;
    const cheap = await api('GET', '/vendors?maxPrice=5000000', { token: coupleToken });
    assert.ok(cheap.data.length > 0 && cheap.data.length < all.length);
    assert.ok(cheap.data.every((v) => v.minPrice === null || v.minPrice <= 5000000));
    const pricey = await api('GET', '/vendors?minPrice=30000000', { token: coupleToken });
    assert.ok(pricey.data.every((v) => v.maxPrice === null || v.maxPrice >= 30000000));
    const catId = all[0].categoryId;
    assert.ok((await api('GET', `/vendors?category=${catId}`, { token: coupleToken })).data.every((v) => v.categoryId === catId));
    assert.ok((await api('GET', '/vendors?q=Adora', { token: coupleToken })).data.every((v) => v.name.includes('Adora')));
    const saved = (await api('GET', '/vendors/saved', { token: coupleToken })).data;
    assert.deepEqual((await api('GET', '/vendors?saved=1', { token: coupleToken })).data.map((v) => v.id).sort(), [...saved].sort());
    assert.equal((await api('GET', '/vendors?minPrice=9&maxPrice=1', { token: coupleToken })).status, 400);
    assert.equal((await api('GET', '/vendors?maxPrice=abc', { token: coupleToken })).status, 400);
  });
  test('cặp đôi không gọi được API admin', async () => {
    assert.equal((await api('GET', '/admin/users', { token: coupleToken })).status, 403);
  });
  test('admin không đọc được dữ liệu riêng của cặp đôi', async () => {
    assert.equal((await api('GET', '/guests', { token: adminToken })).status, 403);
    assert.equal((await api('GET', '/ai/conversations', { token: adminToken })).status, 403);
  });
  test('admin: danh mục + nhà cung cấp có bảng giá, ẩn/hiện', async () => {
    const c = await api('POST', '/admin/categories', { token: adminToken, body: { name: '[TEST] Xe hoa', description: 'Xe cưới' } });
    assert.equal(c.status, 201);
    catId = c.data.id;
    const body = { name: '[TEST] Xe Hoa Sài Gòn', categoryId: catId, priceRange: '2 – 5 triệu ₫ / xe', phone: '0900 000 000', address: 'Quận 1', visible: true,
      packages: [{ name: 'Xe 4 chỗ', price: '2.000.000 ₫' }, { name: 'Xe 7 chỗ', price: '3.000.000 ₫' }] };
    assert.equal((await api('POST', '/admin/vendors', { token: adminToken, body: { ...body, phone: '' } })).status, 400);
    const v = await api('POST', '/admin/vendors', { token: adminToken, body });
    assert.equal(v.status, 201);
    assert.equal(v.data.packages.length, 2);
    assert.deepEqual([v.data.minPrice, v.data.maxPrice], [2000000, 5000000], 'tự tách khoảng giá thành số');
    vendorId = v.data.id;
    const hidden = await api('PUT', `/admin/vendors/${vendorId}`, { token: adminToken, body: { ...body, visible: false, packages: [body.packages[0]] } });
    assert.equal(hidden.data.visible, false);
    assert.equal(hidden.data.packages.length, 1);
    assert.equal((await api('GET', `/vendors/${vendorId}`, { token: coupleToken })).status, 404, 'đã ẩn thì cặp đôi không xem được');
    assert.equal((await api('DELETE', `/admin/categories/${catId}`, { token: adminToken })).status, 409, 'danh mục còn nhà cung cấp');
  });
  test('admin: tải ảnh lên', async () => {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    const form = new FormData();
    form.append('image', new Blob([png], { type: 'image/png' }), 'anh.png');
    const res = await fetch(base + '/admin/uploads', { method: 'POST', body: form, headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal(res.status, 201);
    const { url } = await res.json();
    assert.match(url, /^\/uploads\/vendors\/.+\.png$/);
    const img = await fetch(base.replace('/api', '') + url);
    assert.equal(img.status, 200);
    const { unlink } = await import('node:fs/promises');
    const { UPLOAD_DIR } = await import('../src/middleware/security.js');
    await unlink(UPLOAD_DIR + url.replace('/uploads', ''));
  });
  test('admin: khóa / mở khóa tài khoản, khóa xong token cũ hết hiệu lực', async () => {
    const users = (await api('GET', '/admin/users', { token: adminToken })).data;
    const me = users.find((u) => u.email === TEST_EMAIL);
    const admin = users.find((u) => u.role === 'admin');
    assert.equal((await api('PATCH', `/admin/users/${admin.id}`, { token: adminToken, body: { status: 'locked' } })).status, 400);
    assert.equal((await api('PATCH', `/admin/users/${me.id}`, { token: adminToken, body: { status: 'locked' } })).data.status, 'locked');
    assert.equal((await api('GET', '/plan', { token: newToken })).status, 403);
    assert.equal((await api('PATCH', `/admin/users/${me.id}`, { token: adminToken, body: { status: 'active' } })).data.status, 'active');
  });
});

describe('Dashboard', () => {
  test('số liệu tổng hợp khớp với từng phân hệ', async () => {
    const r = await api('GET', '/dashboard', { token: coupleToken });
    assert.equal(r.status, 200);
    const d = r.data;
    assert.equal(d.plan.name, 'Đám cưới Linh & Minh');
    assert.equal(typeof d.plan.daysLeft, 'number');
    assert.equal(d.tasks.total, (await api('GET', '/tasks', { token: coupleToken })).data.length);
    assert.equal(d.tasks.progress, d.plan.progress);
    assert.ok(d.upcomingTasks.length <= 5 && d.upcomingTasks.every((t) => t.status !== 'done'));
    assert.equal(d.guests.total, 240);
    assert.equal(d.budget.spent, 186000000);
    assert.equal(typeof d.unreadNotifications, 'number');
  });
  test('admin và tài khoản chưa có kế hoạch không gọi được', async () => {
    assert.equal((await api('GET', '/dashboard', { token: adminToken })).status, 403);
  });
});

describe('Thông báo', () => {
  let taskId;
  test('nhắc việc sắp đến hạn, quá hạn và vượt ngân sách (tài khoản mới)', async () => {
    taskId = (await api('POST', '/tasks', { token: newToken, body: { title: 'Gửi thiệp', dueDate: await dbDate(2) } })).data.id;
    await api('POST', '/tasks', { token: newToken, body: { title: 'Chốt thực đơn', dueDate: await dbDate(-3) } });
    await api('POST', '/tasks', { token: newToken, body: { title: 'Việc còn xa', dueDate: await dbDate(40) } });
    const r = await api('GET', '/notifications', { token: newToken });
    assert.equal(r.status, 200);
    const types = r.data.items.map((n) => n.type).sort();
    // Ở bài Ngân sách: 1 danh mục vượt dự toán + tổng chi vượt ngân sách
    assert.deepEqual(types, ['budget_over', 'category_over', 'task_due', 'task_overdue']);
    assert.equal(r.data.unread, 4);
    assert.ok(r.data.items.find((n) => n.type === 'task_overdue').message.includes('quá hạn 3 ngày'));
    assert.equal((await api('GET', '/notifications', { token: newToken })).data.items.length, 4, 'gọi lại không tạo trùng');
  });
  test('đánh dấu đã đọc từng cái và tất cả', async () => {
    const items = (await api('GET', '/notifications', { token: newToken })).data.items;
    const r = await api('PATCH', `/notifications/${items[0].id}/read`, { token: newToken });
    assert.equal(r.data.unread, 3);
    const list = (await api('GET', '/notifications', { token: newToken })).data.items;
    assert.equal(list.find((n) => n.id === items[0].id).isRead, true);
    assert.equal(list[list.length - 1].isRead, true, 'thông báo đã đọc xếp sau');
    assert.equal((await api('PATCH', '/notifications/read-all', { token: newToken })).data.unread, 0);
    assert.equal((await api('PATCH', `/notifications/${items[0].id}/read`, { token: coupleToken })).status, 404, 'không đụng được thông báo của người khác');
  });
  test('điều kiện hết đúng thì thông báo chưa đọc tự gỡ, thông báo mới vẫn sinh ra', async () => {
    const t2 = (await api('POST', '/tasks', { token: newToken, body: { title: 'Thử váy', dueDate: await dbDate(1) } })).data.id;
    let r = await api('GET', '/notifications', { token: newToken });
    assert.equal(r.data.unread, 1);
    await api('PUT', `/tasks/${t2}`, { token: newToken, body: { status: 'done' } });
    r = await api('GET', '/notifications', { token: newToken });
    assert.equal(r.data.unread, 0, 'việc đã xong -> thông báo chưa đọc được gỡ');
    assert.ok(!r.data.items.some((n) => n.message.includes('Thử váy')));
    await api('PUT', `/tasks/${taskId}`, { token: newToken, body: { status: 'done' } });
    r = await api('GET', '/notifications', { token: newToken });
    assert.ok(r.data.items.some((n) => n.message.includes('Gửi thiệp') && n.isRead), 'thông báo đã đọc vẫn giữ làm lịch sử');
  });
  test('chỉ cặp đôi dùng được', async () => {
    assert.equal((await api('GET', '/notifications', { token: adminToken })).status, 403);
    assert.equal((await api('GET', '/notifications')).status, 401);
  });
});

describe('Tài liệu API (Swagger)', () => {
  test('có trang /api/docs và file openapi.json đủ các API', async () => {
    const spec = await (await fetch(base + '/docs/openapi.json')).json();
    assert.equal(spec.openapi, '3.0.3');
    const ops = Object.values(spec.paths).reduce((n, p) => n + Object.keys(p).length, 0);
    assert.ok(ops >= 56, `mới có ${ops} API`);
    assert.equal((await fetch(base + '/docs/')).status, 200);
  });
});

describe('Trợ lý AI', () => {
  test('gợi ý trang Tổng quan', async () => {
    const r = await api('GET', '/ai/suggestion', { token: coupleToken });
    assert.equal(r.status, 200);
    assert.ok(r.data.text.length > 0);
  });
  test('lịch sử trò chuyện seed', async () => {
    const list = (await api('GET', '/ai/conversations', { token: coupleToken })).data;
    assert.ok(list.length >= 1);
    const msgs = await api('GET', `/ai/conversations/${list.find((c) => c.messageCount > 0).id}/messages`, { token: coupleToken });
    assert.equal(msgs.data[0].role, 'user');
  });
  test('không xem được hội thoại của người khác', async () => {
    const list = (await api('GET', '/ai/conversations', { token: coupleToken })).data;
    assert.equal((await api('GET', `/ai/conversations/${list[0].id}/messages`, { token: newToken })).status, 404);
  });
  test('ngữ cảnh AI chỉ chứa nhà cung cấp có thật và đang hiển thị (chống bịa đặt)', async () => {
    const { buildPlanContext } = await import('../src/services/aiContext.js');
    const linh = (await query("SELECT Id FROM Users WHERE Email = 'linh.nguyen@example.com'"))[0].Id;
    const ctx = await buildPlanContext(linh);
    assert.match(ctx.text, /Nhà cung cấp trong hệ thống WedMate/);
    assert.match(ctx.text, /The Adora Center/);
    assert.doesNotMatch(ctx.text, /Nhà hàng Hạnh Phúc/, 'nhà cung cấp đang ẩn không được đưa cho AI');
    assert.match(ctx.text, /Nhà hàng: dự toán 150\.000\.000 ₫/);
    const { SYSTEM_PROMPT } = await import('../src/services/gemini.js');
    assert.match(SYSTEM_PROMPT, /TUYỆT ĐỐI không tự nghĩ ra tên/);
  });
  test('hạn mức token trong ngày', async () => {
    const r = await api('GET', '/ai/quota', { token: newToken });
    assert.equal(r.status, 200);
    assert.equal(r.data.used, 0);
    assert.equal(r.data.remaining, r.data.limit);
  });
  test('câu hỏi rỗng bị từ chối', async () => {
    assert.equal((await api('POST', '/ai/chat', { token: newToken, body: { message: '   ' } })).status, 400);
  });
  test('hỏi Gemini (cần GEMINI_API_KEY)', { skip: !process.env.GEMINI_API_KEY && 'chưa có GEMINI_API_KEY' }, async () => {
    const r = await api('POST', '/ai/chat', { token: newToken, body: { message: 'Mình còn bao nhiêu ngày nữa là cưới?' } });
    assert.equal(r.status, 200, r.data?.message);
    assert.equal(r.data.message.role, 'assistant');
    assert.ok(r.data.message.content.length > 0);
    const msgs = await api('GET', `/ai/conversations/${r.data.conversationId}/messages`, { token: newToken });
    assert.equal(msgs.data.length, 2, 'đã lưu câu hỏi và câu trả lời');
  });
});
