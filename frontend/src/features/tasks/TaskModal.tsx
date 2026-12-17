// Hộp thoại thêm / sửa công việc
import { useState } from 'react';
import { Button, Field, Input, Modal, Select } from '../../components/ui';
import type { Task, TaskStatus } from '../../types';
import { STATUS_LABEL, TASK_CATEGORIES } from './taskMeta';

export function TaskModal({ task, onClose, onSave, busy }: {
  task: Partial<Task>; onClose: () => void; onSave: (t: Partial<Task>) => void; busy: boolean;
}) {
  const [f, setF] = useState<Partial<Task>>(task);
  const [err, setErr] = useState<{ title?: string; dueDate?: string }>({});

  const submit = () => {
    const e: typeof err = {};
    if (!f.title?.trim()) e.title = 'Vui lòng nhập tên công việc.';
    else if (f.title.trim().length > 200) e.title = 'Tên công việc tối đa 200 ký tự.';
    if (!f.dueDate) e.dueDate = 'Vui lòng chọn hạn chót.';
    setErr(e);
    if (!Object.keys(e).length) onSave({ ...f, title: f.title!.trim() });
  };

  return (
    <Modal open title={task.id ? 'Sửa công việc' : 'Thêm công việc'} onClose={onClose}
      footer={<>
        <Button variant="outline" onClick={onClose}>Hủy</Button>
        <Button className="w-[185px]" loading={busy} onClick={submit}>{task.id ? 'Lưu thay đổi' : 'Thêm công việc'}</Button>
      </>}>
      <div className="space-y-6">
        <Field label="Tên công việc *" error={err.title}>
          <Input value={f.title ?? ''} invalid={!!err.title} maxLength={200} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Chốt thực đơn tiệc cưới" />
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Danh mục">
            <Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              {TASK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Hạn chót *" error={err.dueDate}>
            <Input type="date" invalid={!!err.dueDate} value={f.dueDate ?? ''} onChange={(e) => setF({ ...f, dueDate: e.target.value })} />
          </Field>
        </div>
        <Field label="Trạng thái" hint="3 trạng thái: Chưa làm · Đang làm · Hoàn thành">
          <Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as TaskStatus })}>
            {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <p className="text-[10px] text-muted">Thông tin sẽ xuất hiện trong checklist của kế hoạch.</p>
      </div>
    </Modal>
  );
}
