import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  /** Adds the accent rule down the leading edge (the design's Target Job card). */
  accentEdge?: boolean;
  /** Removes the default padding for panels that manage their own sections. */
  flush?: boolean;
}

/** Translucent, blurred surface — the reference's `glass-panel`. */
export function GlassPanel({
  accentEdge,
  flush,
  className,
  ...rest
}: GlassPanelProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-(--panel-glass-border) bg-(--panel-glass-bg) p-(--space-5) shadow-(--shadow-sm) [backdrop-filter:var(--panel-blur)]',
        accentEdge && 'border-l-4 border-l-(--color-accent)',
        flush && 'p-0',
        className,
      )}
      {...rest}
    />
  );
}
