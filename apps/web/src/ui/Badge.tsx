import type { HTMLAttributes } from 'react';
import { Badge as ShadBadge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const VARIANT = {
  neutral: 'secondary',
  accent: 'default',
  success: 'secondary',
  warning: 'secondary',
  danger: 'destructive',
} as const;

const TONE: Partial<Record<BadgeTone, string>> = {
  success:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200',
  warning:
    'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
};

/** A short status label, drawn by shadcn/ui. */
export function Badge({ tone = 'neutral', className, ...rest }: BadgeProps) {
  return (
    <ShadBadge
      variant={VARIANT[tone]}
      className={cn(TONE[tone], className)}
      {...rest}
    />
  );
}
