// Tạo dữ liệu mẫu giống thiết kế Figma:  npm run seed
// Yêu cầu: đã chạy database/schema.sql trong SSMS. Chạy lại được nhiều lần (xóa dữ liệu cũ trước).
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { closePool, getPool, withTransaction } from './config/db.js';
import { parsePriceRange } from './utils/price.js';

const USERS = [
  ['Nguyễn Thảo Linh', 'linh.nguyen@example.com', 'linh1234', 'couple', 'active'],
  ['Trần Hoàng Minh', 'minh.tran@example.com', 'minh1234', 'couple', 'active'],
  ['Lê Ngọc Anh', 'anh.le@example.com', 'anh12345', 'couple', 'active'],
  ['Phạm Gia Huy', 'huy.pham@example.com', 'huy12345', 'couple', 'locked'],
  ['WedMate Admin', 'admin@wedmate.example', 'admin123', 'admin', 'active'],
];

const TASKS = [
  ['Chốt thực đơn tiệc cưới', 'Nhà hàng', '2026-11-28', 'doing'], ['Gửi thiệp mời đợt 1', 'Khách mời', '2026-11-30', 'todo'],
  ['Thử váy cưới lần 2', 'Trang phục', '2026-12-02', 'todo'], ['Xác nhận concept trang trí', 'Trang trí', '2026-12-04', 'doing'],
  ['Đặt lịch makeup cô dâu', 'Làm đẹp', '2026-12-06', 'doing'], ['Lên kịch bản lễ thành hôn', 'Nghi lễ', '2026-12-10', 'todo'],
  ['Chụp ảnh cưới ngoại cảnh', 'Chụp ảnh', '2026-11-20', 'done'], ['Đặt cọc nhà hàng', 'Nhà hàng', '2026-11-15', 'done'],
  ['Chọn ban nhạc tiệc', 'Âm thanh', '2026-12-12', 'doing'], ['Đặt hoa cầm tay', 'Trang trí', '2026-12-15', 'doing'],
  ['Mua nhẫn cưới', 'Trang phục', '2026-12-18', 'doing'], ['In thiệp cưới', 'Khách mời', '2026-12-20', 'doing'],
  ['Đặt xe hoa', 'Khác', '2027-01-05', 'todo'], ['Chuẩn bị phong bì mừng', 'Khác', '2027-02-10', 'todo'],
];
const DONE_TASKS = [
  'Chọn ngày cưới', 'Lập danh sách khách mời', 'Khảo sát nhà hàng', 'Chọn studio ảnh', 'Chọn váy cưới', 'Đặt vest chú rể',
  'Thiết kế thiệp', 'Chọn concept tiệc', 'Gặp bên trang trí', 'Đặt lịch thử món', 'Xin lịch nghỉ phép', 'Chọn MC',
  'Mua quà cảm ơn', 'Tạo nhóm chat gia đình', 'Thống nhất ngân sách', 'Chọn bài hát lễ', 'Đặt phòng khách sạn',
  'Chọn phù dâu phù rể', 'Chụp ảnh concept studio', 'Chọn mâm quả', 'Làm visa trăng mật', 'Đặt tour trăng mật',
  'Khám sức khỏe tiền hôn nhân', 'Đăng ký kết hôn', 'Chọn khay tráp', 'Chọn áo dài',
];

// [họ tên, sđt, nhóm, đi kèm, rsvp, ngồi bàn số]
const NAMED_GUESTS = [
  ['Nguyễn Văn An', '0901 234 567', 'Nhà trai', 1, 'confirmed', 1], ['Trần Thị Hương', '0912 345 678', 'Nhà gái', 2, 'confirmed', 1],
  ['Lê Hoàng Nam', '0933 456 789', 'Bạn bè', 0, 'pending', null], ['Phạm Ngọc Mai', '0904 567 890', 'Bạn bè', 1, 'confirmed', null],
  ['Vũ Đức Thành', '0985 678 901', 'Nhà trai', 0, 'pending', null], ['Đặng Thu Hà', '0916 789 012', 'Nhà gái', 1, 'declined', null],
  ['Bùi Minh Khôi', '0907 890 123', 'Bạn bè', 1, 'confirmed', null], ['Nguyễn Thị Lan', '0938 111 222', 'Nhà trai', 1, 'confirmed', 1],
  ['Lê Quốc Bảo', '0977 333 444', 'Nhà trai', 0, 'confirmed', 1],
];

/** Sinh thêm khách cho đủ 240 lời mời: 168 xác nhận · 60 chờ · 12 từ chối; xếp khách xác nhận vào bàn 2–15 */
function generateGuests() {
  const ho = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô'];
  const dem = ['Văn', 'Thị', 'Minh', 'Ngọc', 'Gia', 'Thanh', 'Quốc', 'Thu', 'Hữu', 'Bảo'];
  const ten = ['Anh', 'Bình', 'Châu', 'Dũng', 'Giang', 'Hải', 'Khánh', 'Linh', 'My', 'Nhi', 'Phúc', 'Quân', 'Sơn', 'Trang', 'Uyên', 'Vy', 'Yến', 'Tâm'];
  const groups = ['Nhà trai', 'Nhà gái', 'Bạn bè'];
  const guests = NAMED_GUESTS.map(([fullName, phone, group, companions, rsvp, table]) => ({ fullName, phone, group, companions, rsvp, table }));
  const counts = { confirmed: 168, pending: 60, declined: 12 };
  guests.forEach((g) => counts[g.rsvp]--);
  const queue = [...Array(counts.confirmed).fill('confirmed'), ...Array(counts.pending).fill('pending'), ...Array(counts.declined).fill('declined')];
  queue.forEach((rsvp, i) => guests.push({
    fullName: `${ho[i % ho.length]} ${dem[(i * 3) % dem.length]} ${ten[(i * 7) % ten.length]}`,
    phone: `09${String(10 + (i % 89)).padStart(2, '0')} ${String(100 + i).slice(-3)} ${String(400 + i * 7).slice(-3)}`,
    group: groups[i % 3], companions: 0, rsvp, table: null,
  }));
  let table = 2, seats = 0;
  for (const g of guests) {
    if (g.rsvp !== 'confirmed' || g.table || table > 15) continue;
    g.table = table;
    seats += 1 + g.companions;
    if (seats >= 10) { table++; seats = 0; }
  }
  return guests;
}

const EXPENSES = [
  ['Đặt cọc sảnh tiệc', 'Nhà hàng', '2026-11-15', 63000000], ['Thanh toán đợt 2', 'Nhà hàng', '2026-11-22', 45000000],
  ['Thực đơn & đồ uống', 'Nhà hàng', '2026-11-24', 18000000], ['Hoa tươi & backdrop', 'Trang trí', '2026-11-23', 28000000],
  ['Váy cưới & vest', 'Trang phục', '2026-11-19', 20000000], ['Thiệp, quà & phụ kiện', 'Khác', '2026-11-25', 12000000],
];

const VENDOR_CATEGORIES = [
  ['Nhà hàng', 'Sảnh tiệc & thực đơn'], ['Chụp ảnh', 'Ảnh cưới & phóng sự ngày cưới'], ['Trang trí', 'Thiết kế không gian tiệc'],
  ['Váy cưới', 'Trang phục cô dâu & chú rể'], ['Makeup', 'Trang điểm & làm tóc'], ['Hoa', 'Hoa cưới & hoa trang trí'], ['Âm thanh', 'Âm thanh & ánh sáng'],
];
const ADORA_PACKAGES = [['Tiệc cưới tiêu chuẩn', '4.500.000 ₫ / bàn'], ['Tiệc cưới cao cấp', '6.500.000 ₫ / bàn'], ['Tiệc cưới trọn gói', '8.500.000 ₫ / bàn']];
// [tên, danh mục, quận, giá, sđt, email, địa chỉ, mô tả, ảnh, hiển thị, bảng giá, cặp đôi đã lưu]
const VENDORS = [
  ['The Adora Center', 'Nhà hàng', 'Tân Bình', '4,5 – 8,5 triệu ₫ / bàn', '028 3949 3388', 'hello@adora.example', '431 Hoàng Văn Thụ, phường 4, quận Tân Bình, TP. Hồ Chí Minh', 'Sảnh tiệc thanh lịch với gam màu ấm, hệ thống ánh sáng hiện đại và đội ngũ phục vụ chu đáo cho những buổi tiệc từ 20 đến 80 bàn.', '/images/vendor-adora.jpg', 1, ADORA_PACKAGES, false],
  ['Lumière Studio', 'Chụp ảnh', 'Quận 3', '12 – 35 triệu ₫ / gói', '0903 123 456', 'hi@lumiere.example', '12 Võ Văn Tần, Quận 3, TP. Hồ Chí Minh', 'Studio ảnh cưới phong cách điện ảnh, nhẹ nhàng và tự nhiên.', '/images/vendor-lumiere.jpg', 1, [['Gói studio', '12.000.000 ₫'], ['Gói ngoại cảnh', '22.000.000 ₫'], ['Gói trọn ngày cưới', '35.000.000 ₫']], true],
  ['Mộc Wedding', 'Trang trí', 'Bình Thạnh', '20 – 60 triệu ₫ / gói', '0908 222 333', 'moc@wedding.example', '88 Điện Biên Phủ, Bình Thạnh, TP. Hồ Chí Minh', 'Trang trí tiệc cưới tối giản, mộc mạc với hoa tươi theo mùa.', '/images/vendor-moc.jpg', 1, [], true],
  ['Dear Bride Bridal', 'Váy cưới', 'Quận 1', '5 – 25 triệu ₫ / bộ', '0909 444 555', 'dear@bride.example', '25 Lê Thánh Tôn, Quận 1, TP. Hồ Chí Minh', 'Váy cưới thiết kế và cho thuê, may đo theo số đo cô dâu.', '/images/vendor-dearbride.jpg', 1, [], false],
  ['The Adora Premium', 'Nhà hàng', 'Phú Nhuận', '5 – 9 triệu ₫ / bàn', '028 3844 5566', 'premium@adora.example', '21 Phan Đình Phùng, Phú Nhuận, TP. Hồ Chí Minh', 'Không gian tiệc sang trọng, sức chứa lớn.', '/images/vendor-adora.jpg', 1, ADORA_PACKAGES, false],
  ['Mộc Florist', 'Hoa', 'Quận 3', '2 – 15 triệu ₫ / gói', '0911 666 777', 'florist@moc.example', '5 Tú Xương, Quận 3, TP. Hồ Chí Minh', 'Hoa cưới cầm tay, hoa cài áo và hoa trang trí bàn tiệc.', '/images/vendor-moc.jpg', 1, [], true],
  ['Nhà hàng Hạnh Phúc', 'Nhà hàng', 'Quận 10', '3 – 5 triệu ₫ / bàn', '028 3865 1234', 'hp@restaurant.example', '300 3 Tháng 2, Quận 10, TP. Hồ Chí Minh', 'Nhà hàng tiệc cưới bình dân, phục vụ nhanh.', null, 0, [], false],
  ['Hương Makeup', 'Makeup', 'Gò Vấp', '3 – 8 triệu ₫ / lần', '0922 888 999', 'huong@makeup.example', 'Gò Vấp, TP. Hồ Chí Minh', 'Trang điểm cô dâu phong cách Hàn Quốc trong trẻo.', null, 1, [], false],
  ['Soul Sound', 'Âm thanh', 'Quận 7', '8 – 20 triệu ₫ / gói', '0933 000 111', 'soul@sound.example', 'Quận 7, TP. Hồ Chí Minh', 'Âm thanh, ánh sáng và ban nhạc acoustic cho tiệc cưới.', null, 1, [], false],
];

const AI_CONVERSATIONS = [
  ['Phân bổ ngân sách cưới', [
    ['user', 'Với ngân sách 300 triệu và 240 khách, mình nên phân bổ chi phí thế nào để không bị vượt?'],
    ['assistant', 'Linh ơi, mình gợi ý ưu tiên ngân sách cho trải nghiệm của hai bạn và khách mời. Với 300 triệu, bạn có thể tham khảo:\n\n' +
      '| Hạng mục | Tỉ lệ | Số tiền |\n|---|---|---|\n| Nhà hàng & tiệc cưới | 60% | 180.000.000 ₫ |\n| Hoa & trang trí | 18% | 54.000.000 ₫ |\n' +
      '| Trang phục & làm đẹp | 14% | 42.000.000 ₫ |\n| Thiệp, quà & các chi phí khác | 8% | 24.000.000 ₫ |\n\n' +
      'Bạn đã chi 186 triệu, còn 114 triệu. Trước khi chốt khoản mới, hãy đối chiếu phần ngân sách còn lại của từng danh mục nhé.'],
  ]],
  ['Lên lịch gửi thiệp mời', []], ['Lưu ý khi chọn nhà hàng', []],
];

async function main() {
  await getPool();
  console.log('Đang tạo dữ liệu mẫu...');
  const hashes = await Promise.all(USERS.map(([, , pw]) => bcrypt.hash(pw, 10)));

  await withTransaction(async (tx) => {
    // Xóa dữ liệu cũ (theo thứ tự khóa ngoại)
    for (const t of ['Notifications', 'RevokedTokens', 'ChatMessages', 'ChatSessions', 'SavedVendors', 'VendorPackages', 'Vendors', 'VendorCategories',
      'Expenses', 'BudgetCategories', 'Guests', 'WeddingTables', 'Tasks', 'Plans', 'Users']) await tx.query(`DELETE FROM ${t}`);

    const userId = {};
    for (const [i, [fullName, email, , role, status]] of USERS.entries()) {
      userId[email] = (await tx.one(
        'INSERT INTO Users (FullName, Email, PasswordHash, Role, Status) OUTPUT INSERTED.Id AS id VALUES (@fullName, @email, @hash, @role, @status)',
        { fullName, email, hash: hashes[i], role, status },
      )).id;
    }
    const linh = userId['linh.nguyen@example.com'];

    const pid = (await tx.one(
      `INSERT INTO Plans (UserId, Name, BrideName, GroomName, WeddingDate, Venue, Budget) OUTPUT INSERTED.Id AS id
       VALUES (@uid, @name, @bride, @groom, @date, @venue, @budget)`,
      { uid: linh, name: 'Đám cưới Linh & Minh', bride: 'Nguyễn Thảo Linh', groom: 'Trần Hoàng Minh', date: '2027-02-20', venue: 'The Adora Center, TP. Hồ Chí Minh', budget: 300000000 },
    )).id;

    const allTasks = [...TASKS, ...DONE_TASKS.map((t, i) => [t, 'Khác', `2026-10-${String(i + 1).padStart(2, '0')}`, 'done'])];
    for (const [title, category, due, status] of allTasks)
      await tx.query('INSERT INTO Tasks (PlanId, Title, Category, DueDate, Status) VALUES (@pid, @title, @category, @due, @status)', { pid, title, category, due, status });

    const tableId = {};
    for (let n = 1; n <= 24; n++) {
      tableId[n] = (await tx.one(
        'INSERT INTO WeddingTables (PlanId, Number, Label, Capacity) OUTPUT INSERTED.Id AS id VALUES (@pid, @n, @label, 10)',
        { pid, n, label: n === 1 ? 'Gia đình nhà trai' : n === 2 ? 'Gia đình nhà gái' : null },
      )).id;
    }
    for (const g of generateGuests())
      await tx.query(
        `INSERT INTO Guests (PlanId, FullName, Phone, GroupName, Companions, Rsvp, TableId)
         VALUES (@pid, @fullName, @phone, @group, @companions, @rsvp, @tableId)`,
        { pid, fullName: g.fullName, phone: g.phone, group: g.group, companions: g.companions, rsvp: g.rsvp, tableId: g.table ? tableId[g.table] : null },
      );

    const budgetCat = {};
    // Dự toán riêng từng danh mục (tổng = 300 triệu = ngân sách kế hoạch)
    for (const [name, planned] of [['Nhà hàng', 150000000], ['Trang trí', 60000000], ['Trang phục', 40000000], ['Khác', 50000000]])
      budgetCat[name] = (await tx.one('INSERT INTO BudgetCategories (PlanId, Name, Planned) OUTPUT INSERTED.Id AS id VALUES (@pid, @name, @planned)', { pid, name, planned })).id;
    for (const [name, cat, date, amount] of EXPENSES)
      await tx.query('INSERT INTO Expenses (PlanId, CategoryId, Name, SpentDate, Amount) VALUES (@pid, @cid, @name, @date, @amount)', { pid, cid: budgetCat[cat], name, date, amount });

    const vendorCat = {};
    for (const [name, description] of VENDOR_CATEGORIES)
      vendorCat[name] = (await tx.one('INSERT INTO VendorCategories (Name, Description) OUTPUT INSERTED.Id AS id VALUES (@name, @description)', { name, description })).id;
    for (const [name, cat, district, price, phone, email, address, description, image, visible, packages, saved] of VENDORS) {
      const vid = (await tx.one(
        `INSERT INTO Vendors (CategoryId, Name, District, PriceRange, MinPrice, MaxPrice, Phone, Email, Address, Description, Image, Visible)
         OUTPUT INSERTED.Id AS id VALUES (@cid, @name, @district, @price, @minPrice, @maxPrice, @phone, @email, @address, @description, @image, @visible)`,
        { cid: vendorCat[cat], name, district, price, minPrice: parsePriceRange(price).min, maxPrice: parsePriceRange(price).max, phone, email, address, description, image, visible },
      )).id;
      for (const [pn, pp] of packages) await tx.query('INSERT INTO VendorPackages (VendorId, Name, Price) VALUES (@vid, @pn, @pp)', { vid, pn, pp });
      if (saved) await tx.query('INSERT INTO SavedVendors (UserId, VendorId) VALUES (@uid, @vid)', { uid: linh, vid });
    }

    for (const [title, messages] of AI_CONVERSATIONS) {
      const cid = (await tx.one('INSERT INTO ChatSessions (UserId, Title) OUTPUT INSERTED.Id AS id VALUES (@uid, @title)', { uid: linh, title })).id;
      for (const [role, content] of messages)
        await tx.query('INSERT INTO ChatMessages (SessionId, Role, Content) VALUES (@cid, @role, @content)', { cid, role, content });
    }
  });

  console.log('✔ Xong! Đăng nhập thử:');
  console.log('   Cặp đôi: linh.nguyen@example.com / linh1234');
  console.log('   Admin:   admin@wedmate.example / admin123');
  await closePool();
}

main().catch(async (e) => {
  console.error('✘ Lỗi seed:', e.message);
  if (/Invalid object name/i.test(e.message)) console.error('  Hãy chạy database/schema.sql trong SSMS trước.');
  await closePool();
  process.exit(1);
});
