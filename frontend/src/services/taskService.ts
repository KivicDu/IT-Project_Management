// Công việc chuẩn bị cưới — API /api/tasks (BKHNK-87)
import { USE_MOCK, del, get, post, put } from './http';
import { mockTask } from './mock/store';
import type { Task } from '../types';

export type TaskInput = Omit<Task, 'id'>;

export const taskService = {
  list: () => (USE_MOCK ? mockTask.list() : get<Task[]>('/tasks')),
  create: (t: TaskInput) => (USE_MOCK ? mockTask.create(t) : post<Task>('/tasks', t)),
  update: (id: number, t: Partial<TaskInput>) => (USE_MOCK ? mockTask.update(id, t) : put<Task>(`/tasks/${id}`, t)),
  remove: (id: number) => (USE_MOCK ? mockTask.remove(id) : del<void>(`/tasks/${id}`)),
};
