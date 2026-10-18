import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import './glass-panel.css';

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
        'ui-glass',
        accentEdge && 'ui-glass--accent-edge',
        flush && 'ui-glass--flush',
        className,
      )}
      {...rest}
    />
  );
}
