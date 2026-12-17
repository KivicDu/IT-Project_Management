// Chế độ xem Kanban: 3 cột Chưa làm / Đang làm / Hoàn thành.
// Đổi trạng thái bằng cách kéo thả thẻ sang cột khác, hoặc bấm mũi tên trên thẻ (dùng được trên điện thoại).
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { cn, formatDate, isoDate } from '../../utils/format';
import type { Task, TaskStatus } from '../../types';
import { STATUS_LABEL, STATUS_ORDER, STATUS_STYLE } from './taskMeta';

export function TaskBoard({ tasks, onMove, onEdit, onDelete }: {
  tasks: Task[];
  onMove: (t: Task, status: TaskStatus) => void;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
}) {
  const [dragId, setDragId] = useState<number | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);
  const today = isoDate();

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {STATUS_ORDER.map((status, col) => {
        const items = tasks.filter((t) => t.status === status);
        return (
          <section
            key={status}
            onDragOver={(e) => { e.preventDefault(); setOver(status); }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              const id = Number(e.dataTransfer.getData('text/plain')) || dragId;
              const t = tasks.find((x) => x.id === id);
              if (t && t.status !== status) onMove(t, status);
              setDragId(null); setOver(null);
            }}
            className={cn('rounded-2xl border bg-sage-50/60 p-3 transition', over === status ? 'border-sage-500 bg-sage-100' : 'border-line')}
            aria-label={`Cột ${STATUS_LABEL[status]}`}
          >
            <header className="mb-3 flex items-center justify-between px-1">
              <span className={cn('rounded-md px-2.5 py-1 text-[10px] font-medium', STATUS_STYLE[status])}>{STATUS_LABEL[status]}</span>
              <span className="text-[11px] text-muted">{items.length}</span>
            </header>
            <div className="space-y-2.5">
              {items.map((t) => {
                const overdue = t.status !== 'done' && t.dueDate < today;
                return (
                  <article
                    key={t.id}
                    draggable
                    onDragStart={(e) => { e.dataTransfer.setData('text/plain', String(t.id)); e.dataTransfer.effectAllowed = 'move'; setDragId(t.id); }}
                    onDragEnd={() => { setDragId(null); setOver(null); }}
                    className={cn('cursor-grab rounded-xl border border-line bg-white p-3.5 shadow-sm active:cursor-grabbing', dragId === t.id && 'opacity-50')}
                  >
                    <p className={cn('text-[12px] font-medium', t.status === 'done' ? 'text-muted line-through' : 'text-ink')}>{t.title}</p>
                    <div className="mt-2 flex items-center justify-between text-[10px]">
                      <span className="text-muted">{t.category}</span>
                      <span className={overdue ? 'font-medium text-danger' : 'text-muted'}>{overdue ? 'Quá hạn · ' : ''}{formatDate(t.dueDate)}</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-line-soft pt-2.5">
                      <div className="flex gap-1">
                        <button disabled={col === 0} onClick={() => onMove(t, STATUS_ORDER[col - 1])} aria-label="Chuyển sang cột trước"
                          className="grid size-7 place-items-center rounded-md text-muted hover:bg-sage-50 disabled:opacity-30"><ChevronLeft size={15} /></button>
                        <button disabled={col === 2} onClick={() => onMove(t, STATUS_ORDER[col + 1])} aria-label="Chuyển sang cột sau"
                          className="grid size-7 place-items-center rounded-md text-muted hover:bg-sage-50 disabled:opacity-30"><ChevronRight size={15} /></button>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => onEdit(t)} aria-label="Sửa" className="grid size-7 place-items-center rounded-md text-forest hover:bg-sage-50"><Pencil size={14} /></button>
                        <button onClick={() => onDelete(t)} aria-label="Xóa" className="grid size-7 place-items-center rounded-md text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  </article>
                );
              })}
              {items.length === 0 && <p className="rounded-xl border border-dashed border-line px-3 py-8 text-center text-[11px] text-muted">Kéo thẻ vào đây</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
