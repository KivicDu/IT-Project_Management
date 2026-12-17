import type { TaskStatus } from '../../types';

export const STATUS_LABEL: Record<TaskStatus, string> = { todo: 'Chưa làm', doing: 'Đang làm', done: 'Hoàn thành' };
export const STATUS_ORDER: TaskStatus[] = ['todo', 'doing', 'done'];
export const STATUS_STYLE: Record<TaskStatus, string> = {
  todo: 'bg-todo-bg text-todo', doing: 'bg-doing-bg text-doing', done: 'bg-done-bg text-done',
};
export const TASK_CATEGORIES = ['Nhà hàng', 'Khách mời', 'Trang phục', 'Trang trí', 'Làm đẹp', 'Nghi lễ', 'Chụp ảnh', 'Âm thanh', 'Khác'];

export type TimeFilter = 'all' | 'week' | 'month' | 'overdue';
