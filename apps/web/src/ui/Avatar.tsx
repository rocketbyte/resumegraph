import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export interface AvatarProps {
  /** Full name / label used for initials and alt text. */
  name?: string;
  src?: string;
  /** CSS size (default 2rem). */
  size?: string;
  className?: string;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Circular avatar: image if provided, else initials fallback. */
export function Avatar({
  name = '',
  src,
  size = '2rem',
  className,
}: AvatarProps) {
  const style = {
    width: size,
    height: size,
    fontSize: `calc(${size} * 0.4)`,
  } as CSSProperties;
  return (
    <span
      className={cn('ui-avatar', className)}
      style={style}
      aria-hidden={!name}
    >
      {src ? <img src={src} alt={name} /> : initials(name)}
    </span>
  );
}
