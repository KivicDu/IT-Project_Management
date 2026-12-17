// Toàn bộ đường dẫn của website ở một chỗ, tránh gõ chuỗi rải rác trong component.
export const PATHS = {
  home: '/',
  login: '/dang-nhap',
  register: '/dang-ky',
  createPlan: '/khoi-tao',

  // Cặp đôi (Customer)
  app: '/app',
  dashboard: '/app/tong-quan',
  tasks: '/app/cong-viec',
  guests: '/app/khach-moi',
  seating: '/app/khach-moi/so-do',
  budget: '/app/ngan-sach',
  vendors: '/app/nha-cung-cap',
  vendorDetail: (id: number | string) => `/app/nha-cung-cap/${id}`,
  assistant: '/app/tro-ly-ai',
  profile: '/app/ho-so',
  planSettings: '/app/ho-so/ke-hoach',

  // Quản trị viên (Admin)
  admin: '/admin',
  adminVendors: '/admin/nha-cung-cap',
  adminCategories: '/admin/danh-muc',
  adminUsers: '/admin/tai-khoan',

  // Trang xem Design System cho nhóm dev
  designSystem: '/design-system',
} as const;
