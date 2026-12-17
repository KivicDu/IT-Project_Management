import { Link } from 'react-router-dom';
import { Construction } from 'lucide-react';
import { Card } from '../components/ui';
import { PATHS } from '../routes/paths';

/**
 * Trang tạm cho các màn hình chưa làm.
 * Mỗi trang ghi rõ task Jira sẽ xây dựng nó để cả nhóm dễ theo dõi.
 * embedded = true khi nằm bên trong AppLayout (đã có sidebar, header).
 */
export default function PlaceholderPage({ title, task, embedded = false }: { title: string; task: string; embedded?: boolean }) {
  const body = (
    <div className="mx-auto max-w-md text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-sage-100 text-forest"><Construction size={22} strokeWidth={1.6} /></span>
      <h1 className="mt-4 font-serif text-3xl text-forest">{title}</h1>
      <p className="mt-3 text-sm text-muted">
        Màn hình này đang được xây dựng ở task <span className="font-medium text-ink">{task}</span>.
      </p>
      {!embedded && (
        <Link to={PATHS.home} className="mt-6 inline-block text-sm font-medium text-forest underline underline-offset-4">Về trang chủ</Link>
      )}
    </div>
  );
  if (embedded) return <Card className="px-6 py-16">{body}</Card>;
  return <main className="grid min-h-screen place-items-center px-4">{body}</main>;
}
