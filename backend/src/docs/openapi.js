// Đặc tả REST API WedMate theo chuẩn OpenAPI 3.0 (Swagger).
// Xem và bấm thử tại http://localhost:5000/api/docs
// Nhập vào Postman: Import -> Link -> http://localhost:5000/api/docs/openapi.json

/* ---------- Hàm viết tắt cho gọn ---------- */
const str = (example, extra = {}) => ({ type: 'string', example, ...extra });
const int = (example, extra = {}) => ({ type: 'integer', example, ...extra });
const bool = (example) => ({ type: 'boolean', example });
const arr = (items) => ({ type: 'array', items });
const obj = (properties, required) => ({ type: 'object', properties, ...(required ? { required } : {}) });
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const enumOf = (values, example = values[0]) => ({ type: 'string', enum: values, example });
const date = (example) => str(example, { format: 'date' });

const json = (schema) => ({ content: { 'application/json': { schema } } });
const ok = (schema, description = 'Thành công') => ({ description, ...json(schema) });
const err = (description) => ({ description, ...json(ref('Error')) });
const noContent = { description: 'Đã xóa (không có nội dung)' };
const body = (schema) => ({ required: true, ...json(schema) });
const idPath = { name: 'id', in: 'path', required: true, schema: { type: 'integer' } };
const qp = (name, schema, description) => ({ name, in: 'query', required: false, schema, description });

const E401 = err('Chưa đăng nhập / phiên hết hạn');
const E403 = err('Không đúng vai trò hoặc tài khoản bị khóa');
const E400 = err('Dữ liệu không hợp lệ');
const E404 = err('Không tìm thấy');
const E409 = err('Trùng dữ liệu hoặc đang được sử dụng');

/** Tạo 1 operation: tag, tóm tắt, quyền, body, tham số, phản hồi */
function op(tag, summary, { auth = 'couple', req, params = [], res = {}, desc } = {}) {
  const who = { public: 'Không cần đăng nhập', user: 'Đã đăng nhập (mọi vai trò)', couple: 'Cặp đôi (Customer)', admin: 'Quản trị viên (Admin)' }[auth];
  const o = {
    tags: [tag], summary,
    description: [`**Quyền:** ${who}`, desc].filter(Boolean).join('\n\n'),
    parameters: params,
    responses: { ...res, ...(auth === 'public' ? {} : { 401: E401 }), ...(auth === 'couple' || auth === 'admin' ? { 403: E403 } : {}) },
  };
  if (auth !== 'public') o.security = [{ bearerAuth: [] }];
  if (req) o.requestBody = body(req);
  return o;
}

/* ---------- Schemas ---------- */
const schemas = {
  Error: obj({ message: str('Vui lòng nhập email.') }),
  User: obj({ id: int(1), fullName: str('Nguyễn Thảo Linh'), email: str('linh.nguyen@example.com'), role: enumOf(['couple', 'admin']), status: enumOf(['active', 'locked']) }),
  AuthResult: obj({ token: str('eyJhbGciOiJIUzI1NiIs...'), user: ref('User') }),
  Plan: obj({
    id: int(1), name: str('Đám cưới Linh & Minh'), brideName: str('Nguyễn Thảo Linh'), groomName: str('Trần Hoàng Minh'),
    weddingDate: date('2027-02-20'), venue: str('The Adora Center'), budget: int(300000000),
    daysLeft: int(75, { description: 'Số ngày đếm ngược tới ngày cưới (âm = đã qua)' }),
    progress: int(36, { description: '% công việc đã hoàn thành' }),
  }),
  PlanInput: obj({ name: str('Đám cưới Linh & Minh'), brideName: str('Nguyễn Thảo Linh'), groomName: str('Trần Hoàng Minh'), weddingDate: date('2027-02-20'), venue: str('The Adora Center'), budget: int(300000000) }, ['name', 'brideName', 'groomName', 'weddingDate']),
  Task: obj({ id: int(3), title: str('Chốt thực đơn tiệc cưới'), category: str('Nhà hàng'), dueDate: date('2026-12-10'), status: enumOf(['todo', 'doing', 'done']) }),
  TaskInput: obj({ title: str('Chốt thực đơn tiệc cưới'), category: str('Nhà hàng'), dueDate: date('2026-12-10'), status: enumOf(['todo', 'doing', 'done']) }, ['title', 'dueDate']),
  TaskStats: obj({ total: int(14), done: int(2), doing: int(7), todo: int(5), overdue: int(3), dueSoon: int(1), progress: int(14) }),
  Guest: obj({ id: int(5), fullName: str('Nguyễn Văn An'), phone: str('0901 234 567'), group: enumOf(['Nhà trai', 'Nhà gái', 'Bạn bè']), companions: int(1), rsvp: enumOf(['pending', 'confirmed', 'declined'], 'confirmed'), tableId: int(1, { nullable: true }) }),
  GuestInput: obj({ fullName: str('Nguyễn Văn An'), phone: str('0901 234 567'), group: enumOf(['Nhà trai', 'Nhà gái', 'Bạn bè']), companions: int(1), rsvp: enumOf(['pending', 'confirmed', 'declined']), tableId: int(1, { nullable: true, description: 'Chỉ khách đã xác nhận mới xếp bàn' }) }, ['fullName']),
  GuestGroupStats: obj({ group: str('Nhà trai'), total: int(80), confirmed: int(52), pending: int(20), declined: int(8), attendees: int(70), unseated: int(10) }),
  GuestStats: obj({ total: int(240), confirmed: int(156), pending: int(64), declined: int(20), attendees: int(198), unseated: int(30), responseRate: int(73), byGroup: arr(ref('GuestGroupStats')) }),
  Table: obj({ id: int(1), number: int(1), label: str('Bàn gia đình'), capacity: int(10) }),
  BudgetCategory: obj({ id: int(1), name: str('Nhà hàng'), planned: int(150000000, { description: 'Dự toán riêng của danh mục, 0 = chưa đặt' }) }),
  BudgetCategoryInput: obj({ name: str('Nhà hàng'), planned: int(150000000) }, ['name']),
  Expense: obj({ id: int(1), name: str('Đặt cọc sảnh tiệc'), categoryId: int(1), date: date('2026-11-15'), amount: int(63000000), note: str('') }),
  ExpenseInput: obj({ name: str('Đặt cọc sảnh tiệc'), categoryId: int(1), date: date('2026-11-15'), amount: int(63000000), note: str('') }, ['name', 'categoryId', 'date', 'amount']),
  BudgetSummary: obj({
    budget: int(300000000), planned: int(300000000), spent: int(186000000), remaining: int(114000000), unallocated: int(0),
    percentUsed: int(62), overBudget: bool(false), plannedOverBudget: bool(false), overCategories: int(0),
    categories: arr(obj({ id: int(1), name: str('Nhà hàng'), planned: int(150000000), spent: int(126000000), expenseCount: int(3), remaining: int(24000000, { nullable: true }), percent: int(84, { nullable: true }), over: bool(false) })),
  }),
  VendorCategory: obj({ id: int(1), name: str('Nhà hàng'), description: str('Sảnh tiệc & thực đơn'), active: bool(true) }),
  Vendor: obj({
    id: int(1), categoryId: int(1), name: str('The Adora Center'), district: str('Tân Bình'), priceRange: str('4,5 – 8,5 triệu ₫ / bàn'),
    minPrice: int(4500000, { nullable: true, description: 'Tự tách từ priceRange' }), maxPrice: int(8500000, { nullable: true }),
    phone: str('028 3949 3388'), email: str('hello@adora.example'), address: str('431 Hoàng Văn Thụ, Tân Bình'), description: str('Sảnh tiệc thanh lịch...'),
    image: str('/images/vendor-adora.jpg'), visible: bool(true), packages: arr(obj({ name: str('Tiệc cưới tiêu chuẩn'), price: str('4.500.000 ₫ / bàn') })),
  }),
  VendorInput: obj({ categoryId: int(1), name: str('The Adora Center'), district: str('Tân Bình'), priceRange: str('4,5 – 8,5 triệu ₫ / bàn'), phone: str('028 3949 3388'), email: str('hello@adora.example'), address: str('431 Hoàng Văn Thụ'), description: str(''), image: str('/uploads/vendors/abc.jpg'), visible: bool(true), packages: arr(obj({ name: str('Gói tiêu chuẩn'), price: str('4.500.000 ₫ / bàn') })) }, ['categoryId', 'name', 'priceRange', 'phone', 'address']),
  Notification: obj({ id: int(7), type: enumOf(['task_due', 'task_overdue', 'budget_over', 'category_over'], 'task_overdue'), title: str('Công việc quá hạn'), message: str('"Gửi thiệp mời đợt 1" đã quá hạn 7 ngày (hạn 30/11/2026).'), link: str('/tasks'), isRead: bool(false), createdAt: str('2026-12-07T08:30:00.000Z', { format: 'date-time' }) }),
  ChatMessage: obj({ id: int(12), role: enumOf(['user', 'assistant'], 'assistant'), content: str('Linh ơi, với 300 triệu...'), createdAt: str('2026-12-07T08:30:00.000Z', { format: 'date-time' }) }),
  Dashboard: obj({
    plan: ref('Plan'), tasks: ref('TaskStats'),
    upcomingTasks: arr(obj({ id: int(3), title: str('Thử váy cưới lần 2'), category: str('Trang phục'), dueDate: date('2026-12-08'), status: str('todo'), daysLeft: int(1) })),
    guests: ref('GuestStats'), budget: ref('BudgetSummary'), unreadNotifications: int(4),
  }),
};

/* ---------- Đường dẫn ---------- */
const A = 'Tài khoản', P = 'Hồ sơ', K = 'Kế hoạch cưới', D = 'Dashboard', T = 'Công việc', G = 'Khách mời', B = 'Bàn tiệc',
  N = 'Ngân sách', V = 'Nhà cung cấp', M = 'Quản trị (Admin)', I = 'Trợ lý AI', TB = 'Thông báo';

const paths = {
  '/auth/register': { post: op(A, 'Đăng ký tài khoản cặp đôi', { auth: 'public', req: obj({ fullName: str('Nguyễn Thảo Linh'), email: str('linh@example.com'), password: str('linh1234') }, ['fullName', 'email', 'password']), res: { 201: ok(ref('AuthResult')), 400: E400, 409: err('Email đã được sử dụng'), 429: err('Thử quá nhiều lần') }, desc: 'Mật khẩu ≥ 8 ký tự, gồm chữ và số; được băm bằng Bcrypt (cost 10).' }) },
  '/auth/login': { post: op(A, 'Đăng nhập, nhận JWT', { auth: 'public', req: obj({ email: str('linh.nguyen@example.com'), password: str('linh1234'), role: enumOf(['couple', 'admin']) }, ['email', 'password']), res: { 200: ok(ref('AuthResult')), 401: err('Sai email hoặc mật khẩu'), 403: E403, 429: err('Thử quá nhiều lần') }, desc: 'Gửi token ở header `Authorization: Bearer <token>` cho các API còn lại.' }) },
  '/auth/logout': { post: op(A, 'Đăng xuất (thu hồi token hiện tại)', { auth: 'user', res: { 204: { description: 'Đã đăng xuất' } } }) },
  '/auth/me': { get: op(A, 'Thông tin tài khoản đang đăng nhập', { auth: 'user', res: { 200: ok(ref('User')) } }) },

  '/users/me': {
    get: op(P, 'Xem hồ sơ cá nhân', { auth: 'user', res: { 200: ok(ref('User')) } }),
    put: op(P, 'Cập nhật hồ sơ cá nhân', { auth: 'user', req: obj({ fullName: str('Nguyễn Thảo Linh'), email: str('linh.nguyen@example.com') }, ['fullName', 'email']), res: { 200: ok(ref('User')), 400: E400, 409: E409 } }),
  },
  '/users/me/password': { put: op(P, 'Đổi mật khẩu', { auth: 'user', req: obj({ currentPassword: str('linh1234'), newPassword: str('linhmoi2026') }, ['currentPassword', 'newPassword']), res: { 200: ok(obj({ token: str('eyJ...') }), 'Trả token mới; token cũ không còn dùng được'), 400: E400 } }) },

  '/plan': {
    get: op(K, 'Xem kế hoạch cưới (kèm đếm ngược và % tiến độ)', { res: { 200: ok({ ...ref('Plan'), nullable: true }, 'Kế hoạch, hoặc null nếu chưa tạo') } }),
    post: op(K, 'Tạo kế hoạch cưới (mỗi tài khoản 1 kế hoạch)', { req: ref('PlanInput'), res: { 201: ok(ref('Plan')), 400: E400, 409: E409 } }),
    put: op(K, 'Cập nhật kế hoạch cưới', { req: ref('PlanInput'), res: { 200: ok(ref('Plan')), 400: E400, 404: E404 } }),
  },
  '/dashboard': { get: op(D, 'Số liệu tổng quan trong 1 lần gọi', { res: { 200: ok(ref('Dashboard')), 404: E404 }, desc: 'Ngày cưới, đếm ngược, tiến độ công việc, 5 việc gần hạn, khách mời & RSVP, ngân sách, số thông báo chưa đọc.' }) },

  '/tasks': {
    get: op(T, 'Danh sách công việc (có bộ lọc)', {
      params: [qp('status', enumOf(['todo', 'doing', 'done']), 'Trạng thái'), qp('category', str('Nhà hàng'), 'Danh mục'), qp('due', enumOf(['overdue', 'week', 'upcoming']), 'overdue = quá hạn, week = 7 ngày tới, upcoming = chưa tới hạn'), qp('q', str('thiệp'), 'Tìm theo tên')],
      res: { 200: ok(arr(ref('Task'))), 400: E400 },
    }),
    post: op(T, 'Thêm công việc', { req: ref('TaskInput'), res: { 201: ok(ref('Task')), 400: E400 } }),
  },
  '/tasks/{id}': {
    put: op(T, 'Sửa công việc / đổi trạng thái', { params: [idPath], req: ref('TaskInput'), res: { 200: ok(ref('Task')), 400: E400, 404: E404 } }),
    delete: op(T, 'Xóa công việc', { params: [idPath], res: { 204: noContent } }),
  },

  '/guests': {
    get: op(G, 'Danh sách khách mời (tìm kiếm, lọc)', { params: [qp('q', str('Nguyễn'), 'Tìm theo tên hoặc số điện thoại'), qp('group', enumOf(['Nhà trai', 'Nhà gái', 'Bạn bè']), 'Nhóm'), qp('rsvp', enumOf(['pending', 'confirmed', 'declined']), 'Trạng thái RSVP')], res: { 200: ok(arr(ref('Guest'))), 400: E400 } }),
    post: op(G, 'Thêm khách mời', { req: ref('GuestInput'), res: { 201: ok(ref('Guest')), 400: E400 } }),
  },
  '/guests/stats': { get: op(G, 'Thống kê RSVP (tổng và theo nhóm nhà trai / nhà gái / bạn bè)', { res: { 200: ok(ref('GuestStats')) } }) },
  '/guests/import': { post: op(G, 'Nhập danh sách khách từ file Excel (đã đọc ở frontend)', { req: obj({ guests: arr(ref('GuestInput')) }, ['guests']), res: { 201: ok(obj({ count: int(120), skipped: int(2) })), 400: E400 } }) },
  '/guests/{id}': {
    put: op(G, 'Sửa khách / cập nhật RSVP / xếp bàn', { params: [idPath], req: ref('GuestInput'), res: { 200: ok(ref('Guest')), 400: E400, 404: E404 } }),
    delete: op(G, 'Xóa khách mời', { params: [idPath], res: { 204: noContent } }),
  },

  '/tables': {
    get: op(B, 'Danh sách bàn tiệc', { res: { 200: ok(arr(ref('Table'))) } }),
    post: op(B, 'Thêm bàn', { req: obj({ number: int(1), capacity: int(10), label: str('Bàn gia đình') }, ['number']), res: { 201: ok(ref('Table')), 400: E400, 409: E409 } }),
  },
  '/tables/{id}': { delete: op(B, 'Xóa bàn (khách trong bàn được bỏ xếp chỗ)', { params: [idPath], res: { 204: noContent } }) },

  '/budget/summary': { get: op(N, 'Tổng kết ngân sách: đã chi, số dư, cảnh báo vượt', { res: { 200: ok(ref('BudgetSummary')) }, desc: '`remaining = budget − spent` (âm là vượt). Mỗi danh mục: `remaining = planned − spent`, `over = true` khi chi vượt dự toán.' }) },
  '/budget/categories': {
    get: op(N, 'Danh mục chi tiêu (kèm dự toán)', { res: { 200: ok(arr(ref('BudgetCategory'))) } }),
    post: op(N, 'Thêm danh mục chi tiêu', { req: ref('BudgetCategoryInput'), res: { 201: ok(ref('BudgetCategory')), 400: E400, 409: E409 } }),
  },
  '/budget/categories/{id}': {
    put: op(N, 'Đổi tên / đặt dự toán cho danh mục', { params: [idPath], req: ref('BudgetCategoryInput'), res: { 200: ok(ref('BudgetCategory')), 400: E400, 404: E404, 409: E409 } }),
    delete: op(N, 'Xóa danh mục (không được nếu đã có khoản chi)', { params: [idPath], res: { 204: noContent, 404: E404, 409: E409 } }),
  },
  '/budget/expenses': {
    get: op(N, 'Danh sách khoản chi', { res: { 200: ok(arr(ref('Expense'))) } }),
    post: op(N, 'Thêm khoản chi', { req: ref('ExpenseInput'), res: { 201: ok(ref('Expense')), 400: E400 } }),
  },
  '/budget/expenses/{id}': {
    put: op(N, 'Sửa khoản chi', { params: [idPath], req: ref('ExpenseInput'), res: { 200: ok(ref('Expense')), 400: E400, 404: E404 } }),
    delete: op(N, 'Xóa khoản chi', { params: [idPath], res: { 204: noContent } }),
  },

  '/vendor-categories': { get: op(V, 'Danh mục dịch vụ', { auth: 'user', res: { 200: ok(arr(ref('VendorCategory'))) } }) },
  '/vendors': {
    get: op(V, 'Tra cứu nhà cung cấp (tìm kiếm, lọc theo dịch vụ, khu vực, giá)', {
      auth: 'user',
      params: [qp('q', str('Adora'), 'Tên, mô tả hoặc quận'), qp('category', int(1), 'Id danh mục dịch vụ'), qp('district', str('Quận 3'), 'Quận / huyện'), qp('minPrice', int(5000000), 'Giá từ (₫)'), qp('maxPrice', int(20000000), 'Giá đến (₫) — giá khởi điểm ≤ mức này'), qp('saved', enumOf(['1']), '1 = chỉ nhà cung cấp đã lưu')],
      res: { 200: ok(arr(ref('Vendor'))), 400: E400 },
    }),
  },
  '/vendors/saved': { get: op(V, 'Id các nhà cung cấp đã lưu (♡)', { res: { 200: ok(arr(int(2))) } }) },
  '/vendors/{id}': { get: op(V, 'Chi tiết nhà cung cấp + bảng giá', { auth: 'user', params: [idPath], res: { 200: ok(ref('Vendor')), 404: E404 } }) },
  '/vendors/{id}/save': { post: op(V, 'Lưu / bỏ lưu nhà cung cấp yêu thích', { params: [idPath], res: { 200: ok(obj({ saved: bool(true) })), 404: E404 } }) },

  '/notifications': { get: op(TB, 'Danh sách thông báo + số chưa đọc', { res: { 200: ok(obj({ unread: int(4), items: arr(ref('Notification')) })) }, desc: 'Mỗi lần gọi, hệ thống kiểm tra lại công việc (sắp đến hạn ≤ 3 ngày, quá hạn) và ngân sách (vượt tổng, vượt dự toán danh mục) để thêm / gỡ thông báo cho đúng.' }) },
  '/notifications/{id}/read': { patch: op(TB, 'Đánh dấu 1 thông báo đã đọc', { params: [idPath], res: { 200: ok(obj({ unread: int(3) })), 404: E404 } }) },
  '/notifications/read-all': { patch: op(TB, 'Đánh dấu tất cả đã đọc', { res: { 200: ok(obj({ unread: int(0) })) } }) },

  '/ai/chat': { post: op(I, 'Hỏi WedMate AI (Gemini, theo ngữ cảnh kế hoạch)', {
    req: obj({ conversationId: int(3, { nullable: true }), message: str('Gợi ý phân bổ ngân sách 300 triệu cho mình') }, ['message']),
    res: {
      200: ok(obj({ conversationId: int(3), message: ref('ChatMessage') })), 400: E400,
      429: err('Hỏi quá nhanh hoặc đã hết hạn mức token trong ngày'),
      502: ok(obj({ message: str('AI đang tạm gián đoạn...'), conversationId: int(3), retryable: bool(true) }), 'Gemini lỗi — câu hỏi đã được lưu, gửi lại y hệt để thử lại'),
      504: ok(obj({ message: str('WedMate AI đang phản hồi chậm...'), conversationId: int(3), retryable: bool(true) }), 'Quá thời gian chờ (GEMINI_TIMEOUT_MS)'),
    },
    desc: 'AI chỉ được giới thiệu nhà cung cấp có trong CSDL WedMate (lọc theo ngân sách còn lại).',
  }) },
  '/ai/conversations': { get: op(I, 'Lịch sử các cuộc trò chuyện', { res: { 200: ok(arr(obj({ id: int(3), title: str('Phân bổ ngân sách cưới'), updatedAt: str('2026-12-07T08:30:00Z'), messageCount: int(4) }))) } }) },
  '/ai/conversations/{id}/messages': { get: op(I, 'Tin nhắn trong 1 cuộc trò chuyện', { params: [idPath], res: { 200: ok(arr(ref('ChatMessage'))), 404: E404 } }) },
  '/ai/conversations/{id}': { delete: op(I, 'Xóa cuộc trò chuyện', { params: [idPath], res: { 204: noContent } }) },
  '/ai/suggestion': { get: op(I, 'Một gợi ý ngắn cho trang Tổng quan (không gọi Gemini)', { res: { 200: ok(obj({ text: str('Có 3 công việc đã quá hạn...') })) } }) },
  '/ai/quota': { get: op(I, 'Hạn mức token AI hôm nay', { res: { 200: ok(obj({ used: int(5230), limit: int(100000), remaining: int(94770) })) } }) },

  '/admin/vendors': {
    get: op(M, 'Tất cả nhà cung cấp (kể cả đang ẩn)', { auth: 'admin', res: { 200: ok(arr(ref('Vendor'))) } }),
    post: op(M, 'Thêm nhà cung cấp', { auth: 'admin', req: ref('VendorInput'), res: { 201: ok(ref('Vendor')), 400: E400 } }),
  },
  '/admin/vendors/{id}': { put: op(M, 'Sửa / ẩn / hiện nhà cung cấp', { auth: 'admin', params: [idPath], req: ref('VendorInput'), res: { 200: ok(ref('Vendor')), 400: E400, 404: E404 } }) },
  '/admin/uploads': { post: op(M, 'Tải ảnh nhà cung cấp (JPG/PNG/WebP ≤ 3 MB)', { auth: 'admin', res: { 201: ok(obj({ url: str('/uploads/vendors/1733550000-ab12.jpg') })), 400: E400 } }) },
  '/admin/categories': { post: op(M, 'Thêm danh mục dịch vụ', { auth: 'admin', req: obj({ name: str('Nhẫn cưới'), description: str(''), active: bool(true) }, ['name']), res: { 201: ok(ref('VendorCategory')), 400: E400, 409: E409 } }) },
  '/admin/categories/{id}': {
    put: op(M, 'Sửa / bật / tắt danh mục dịch vụ', { auth: 'admin', params: [idPath], req: obj({ name: str('Nhẫn cưới'), description: str(''), active: bool(false) }), res: { 200: ok(ref('VendorCategory')), 404: E404, 409: E409 } }),
    delete: op(M, 'Xóa danh mục (không được nếu còn nhà cung cấp)', { auth: 'admin', params: [idPath], res: { 204: noContent, 409: E409 } }),
  },
  '/admin/users': { get: op(M, 'Danh sách tài khoản', { auth: 'admin', res: { 200: ok(arr(ref('User'))) } }) },
  '/admin/users/{id}': { patch: op(M, 'Khóa / mở khóa tài khoản (không khóa được admin)', { auth: 'admin', params: [idPath], req: obj({ status: enumOf(['active', 'locked'], 'locked') }, ['status']), res: { 200: ok(ref('User')), 400: E400, 404: E404 } }) },
};

// Form tải ảnh dùng multipart thay vì JSON
paths['/admin/uploads'].post.requestBody = {
  required: true,
  content: { 'multipart/form-data': { schema: obj({ image: { type: 'string', format: 'binary' } }, ['image']) } },
};

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'WedMate API',
    version: '1.0.0',
    description: 'REST API của WedMate — ứng dụng lập kế hoạch đám cưới.\n\n' +
      'Bấm **Authorize**, dán token nhận được từ `POST /auth/login` (tài khoản mẫu: linh.nguyen@example.com / linh1234, admin@wedmate.example / admin123).\n\n' +
      'Mọi lỗi trả về dạng `{ "message": "..." }` bằng tiếng Việt.',
  },
  servers: [{ url: '/api' }],
  tags: [A, P, K, D, T, G, B, N, V, TB, I, M].map((name) => ({ name })),
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } }, schemas },
  paths,
};
