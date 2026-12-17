import { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { cn } from '../../utils/format';

/**
 * Ảnh trong thiết kế (ảnh cưới, ảnh nhà cung cấp).
 * Hãy export ảnh từ Figma và bỏ vào frontend/public/images/ với đúng tên file.
 * Nếu chưa có ảnh, component hiển thị nền màu thay thế để giao diện không bị vỡ.
 */
export function Photo({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(!src);
  if (failed)
    return (
      <div className={cn('grid place-items-center bg-gradient-to-br from-sage-100 via-blush to-peach text-forest/40', className)} aria-label={alt}>
        <ImageIcon size={28} strokeWidth={1.4} />
      </div>
    );
  return <img src={src} alt={alt} className={cn('object-cover', className)} onError={() => setFailed(true)} />;
}
