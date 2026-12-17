// Mọi lời gọi dữ liệu của frontend đi qua thư mục services/.
// VITE_USE_MOCK=true  -> dùng services/mock (dữ liệu mẫu, không cần backend)
// VITE_USE_MOCK=false -> gọi REST API thật của backend Express
export { authService } from './authService';
export { planService, type PlanInput } from './planService';
export { taskService, type TaskInput } from './taskService';
