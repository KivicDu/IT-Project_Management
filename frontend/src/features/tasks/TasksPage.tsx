// Màn hình 06 · Quản lý công việc (BKHNK-89): xem Danh sách hoặc Kanban, lọc theo trạng thái, danh mục, hạn chót
import { useMemo, useState } from 'react';
import { Check, Columns3, Download, List, Plus, Search } from 'lucide-react';
import {
  Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, LoadingState, PageHeader, Pagination, PillTabs, Progress, Select,
} from '../../components/ui';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { taskService } from '../../services';
import { downloadCsv } from '../../utils/csv';
import { cn, formatDate, isoDate } from '../../utils/format';
import { safeStorage } from '../../services/http';
import type { Task, TaskStatus } from '../../types';
import { STATUS_LABEL, STATUS_STYLE, TASK_CATEGORIES, type TimeFilter } from './taskMeta';
import { TaskBoard } from './TaskBoard';
import { TaskModal } from './TaskModal';

const PAGE = 8;
const VIEW_KEY = 'wedmate_tasks_view';
type View = 'list' | 'board';

export default function TasksPage() {
  const toast = useToast();
  const { refreshPlan } = useAuth();
  const { data: tasks, setData, loading, error, reload } = useAsync(taskService.list);
  const [view, setViewState] = useState<View>(() => (safeStorage.get(VIEW_KEY) === 'board' ? 'board' : 'list'));
  const [tab, setTab] = useState<'all' | TaskStatus>('all');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [time, setTime] = useState<TimeFilter>('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Partial<Task> | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [busy, setBusy] = useState(false);

  const setView = (v: View) => { setViewState(v); safeStorage.set(VIEW_KEY, v); };
  const list = tasks ?? [];
  const count = (s: TaskStatus) => list.filter((t) => t.status === s).length;
  const done = count('done');
  const today = isoDate();

  // Lọc chung cho cả 2 chế độ xem (Kanban bỏ qua tab trạng thái vì đã chia cột)
  const filtered = useMemo(() => {
    const week = isoDate(7), month = isoDate(30);
    return list
      .filter((t) => !cat || t.category === cat)
      .filter((t) => t.title.toLowerCase().includes(q.trim().toLowerCase()))
      .filter((t) =>
        time === 'all' ? true
          : time === 'overdue' ? t.dueDate < today && t.status !== 'done'
          : time === 'week' ? t.dueDate >= today && t.dueDate <= week
          : t.dueDate >= today && t.dueDate <= month)
      .sort((a, b) => (a.status === 'done' ? 1 : 0) - (b.status === 'done' ? 1 : 0) || a.dueDate.localeCompare(b.dueDate));
  }, [list, cat, q, time, today]);
  const listItems = filtered.filter((t) => tab === 'all' || t.status === tab);
  const pageItems = listItems.slice((page - 1) * PAGE, page * PAGE);

  /** Đổi trạng thái ngay trên giao diện, lỗi thì tải lại danh sách */
  const setStatus = async (t: Task, status: TaskStatus) => {
    setData(list.map((x) => (x.id === t.id ? { ...x, status } : x)));
    try {
      await taskService.update(t.id, { status });
      refreshPlan().catch(() => {});
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Chưa cập nhật được trạng thái', 'error');
      reload();
    }
  };

  const save = async (t: Partial<Task>) => {
    setBusy(true);
    try {
      if (t.id) {
        const u = await taskService.update(t.id, t);
        setData(list.map((x) => (x.id === u.id ? u : x)));
        toast('Đã lưu thay đổi.');
      } else {
        const c = await taskService.create(t as Omit<Task, 'id'>);
        setData([c, ...list]);
        toast('Đã thêm công việc.');
      }
      setEditing(null);
      refreshPlan().catch(() => {});
    } catch (e) { toast(e instanceof Error ? e.message : 'Lưu thất bại', 'error'); }
    finally { setBusy(false); }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await taskService.remove(deleting.id);
      setData(list.filter((x) => x.id !== deleting.id));
      toast('Đã xóa công việc.');
      setDeleting(null);
      refreshPlan().catch(() => {});
    } catch (e) { toast(e instanceof Error ? e.message : 'Xóa thất bại', 'error'); }
    finally { setBusy(false); }
  };

  const exportCsv = () =>
    downloadCsv('cong-viec.csv', ['Công việc', 'Danh mục', 'Hạn chót', 'Trạng thái'],
      (view === 'list' ? listItems : filtered).map((t) => [t.title, t.category, formatDate(t.dueDate), STATUS_LABEL[t.status]]));

  const resetPage = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };
  const newTask = () => setEditing({ status: 'todo', category: 'Nhà hàng' });

  return (
    <div>
      <PageHeader
        title="Từng bước, đến ngày chung đôi"
        subtitle="Theo dõi công việc theo thời gian, để không bỏ lỡ điều gì quan trọng."
        actions={<Button onClick={newTask}><Plus size={15} /> Thêm công việc</Button>}
      />

      {/* Tiến độ */}
      <Card className="flex flex-col gap-5 p-5 md:flex-row md:items-center">
        <div className="md:w-[420px]">
          <p className="text-[9px] font-medium tracking-wide text-muted">TIẾN ĐỘ KẾ HOẠCH</p>
          <p className="mt-3 flex items-baseline gap-8">
            <span className="text-[27px] font-semibold text-ink">{done} / {list.length}</span>
            <span className="text-[11px] text-muted">công việc đã hoàn thành</span>
          </p>
        </div>
        <div className="flex-1">
          <Progress value={list.length ? (done / list.length) * 100 : 0} height="h-[7px]" />
          <div className="mt-4 flex justify-between text-[10px] text-muted">
            <span>{list.length ? Math.round((done / list.length) * 100) : 0}% hoàn thành</span>
            <span>{list.length - done} việc đang chờ bạn</span>
          </div>
        </div>
      </Card>

      {/* Tab trạng thái + chọn chế độ xem */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        {view === 'list' ? (
          <PillTabs value={tab} onChange={resetPage(setTab)} items={[
            { value: 'all', label: <>Tất cả &nbsp;{list.length}</> },
            { value: 'todo', label: <>Chưa làm &nbsp;{count('todo')}</> },
            { value: 'doing', label: <>Đang làm &nbsp;{count('doing')}</> },
            { value: 'done', label: <>Hoàn thành &nbsp;{done}</> },
          ]} />
        ) : <p className="text-[11px] text-muted">Kéo thẻ sang cột khác để đổi trạng thái.</p>}
        <div className="inline-flex rounded-[9px] bg-sage-100 p-1" role="group" aria-label="Chế độ xem">
          {([['list', 'Danh sách', List], ['board', 'Kanban', Columns3]] as const).map(([v, label, Icon]) => (
            <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
              className={cn('flex h-8 items-center gap-1.5 rounded-[7px] px-3 text-[11px] font-medium', view === v ? 'bg-white text-forest shadow-sm' : 'text-muted')}>
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="mt-5 flex flex-col gap-3 lg:flex-row">
        <div className="relative flex-1 lg:max-w-[496px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Tìm công việc..." className="h-10 border-line pl-10" />
        </div>
        <Select value={cat} onChange={(e) => { setCat(e.target.value); setPage(1); }} className="border-line lg:w-[200px]">
          <option value="">Danh mục: Tất cả</option>
          {TASK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Select value={time} onChange={(e) => { setTime(e.target.value as TimeFilter); setPage(1); }} className="border-line lg:w-[178px]">
          <option value="all">Mốc thời gian</option>
          <option value="week">7 ngày tới</option>
          <option value="month">30 ngày tới</option>
          <option value="overdue">Đã quá hạn</option>
        </Select>
        <Button variant="outline" onClick={exportCsv} className="lg:ml-auto lg:w-[197px]"><Download size={14} /> Xuất danh sách</Button>
      </div>

      <div className="mt-5">
        {loading ? <LoadingState text="Đang tải công việc..." />
          : error ? <ErrorState title="Chưa thể tải công việc." onRetry={reload} />
          : list.length === 0 ? (
            <EmptyState title="Mọi điều bắt đầu từ một việc nhỏ" message="Bạn chưa có công việc nào. Tạo checklist đầu tiên để bắt đầu."
              action={<Button size="sm" variant="outline" onClick={newTask}>Thêm công việc</Button>} />
          ) : view === 'board' ? (
            <TaskBoard tasks={filtered} onMove={setStatus} onEdit={setEditing} onDelete={setDeleting} />
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left">
                  <thead className="bg-sage-50 text-[9px] font-medium tracking-wide text-muted">
                    <tr>
                      <th className="w-14 py-4 pl-5" />
                      <th className="py-4">CÔNG VIỆC</th><th>DANH MỤC</th><th>HẠN CHÓT</th><th>TRẠNG THÁI</th><th className="pr-5">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="text-[11px]">
                    {pageItems.map((t) => {
                      const overdue = t.status !== 'done' && t.dueDate < today;
                      return (
                        <tr key={t.id} className="border-t border-line-soft">
                          <td className="py-4 pl-5">
                            <button onClick={() => setStatus(t, t.status === 'done' ? 'todo' : 'done')}
                              aria-label={t.status === 'done' ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành'}
                              className={cn('grid size-4 place-items-center rounded border', t.status === 'done' ? 'border-sage-600 bg-sage-600 text-white' : 'border-field')}>
                              {t.status === 'done' && <Check size={11} strokeWidth={3} />}
                            </button>
                          </td>
                          <td className={cn('py-4 pr-4 font-medium', t.status === 'done' ? 'text-muted line-through' : 'text-ink-soft')}>{t.title}</td>
                          <td className="text-muted">{t.category}</td>
                          <td className={overdue ? 'font-medium text-danger' : 'text-muted'}>
                            {formatDate(t.dueDate)}{overdue && <span className="ml-1.5 rounded bg-danger-bg px-1.5 py-0.5 text-[9px]">Quá hạn</span>}
                          </td>
                          <td>
                            <select value={t.status} onChange={(e) => setStatus(t, e.target.value as TaskStatus)} aria-label="Trạng thái"
                              className={cn('h-[26px] w-[112px] cursor-pointer rounded-md px-2 text-[10px] font-medium outline-none', STATUS_STYLE[t.status])}>
                              {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                            </select>
                          </td>
                          <td className="pr-5">
                            <button onClick={() => setEditing(t)} className="mr-7 text-forest hover:underline">Sửa</button>
                            <button onClick={() => setDeleting(t)} className="text-rose-600 hover:underline">Xóa</button>
                          </td>
                        </tr>
                      );
                    })}
                    {pageItems.length === 0 && (
                      <tr><td colSpan={6} className="py-10 text-center text-muted">Không có công việc phù hợp bộ lọc.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination page={page} total={listItems.length} pageSize={PAGE} onChange={setPage} label="công việc" />
            </Card>
          )}
      </div>

      {editing && <TaskModal key={editing.id ?? 'new'} task={editing} onClose={() => setEditing(null)} onSave={save} busy={busy} />}
      <ConfirmDialog open={!!deleting} title="Xóa công việc này?" loading={busy}
        message={<>“{deleting?.title}” sẽ bị xóa.<br />Thao tác này không thể hoàn tác.</>}
        confirmText="Xóa công việc" onClose={() => setDeleting(null)} onConfirm={remove} />
    </div>
  );
}
