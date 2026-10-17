import type { HTMLAttributes } from 'react';
import { Alert as ShadAlert } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
}

const TONE: Record<AlertTone, string> = {
  info: '',
  success:
    'border-emerald-600/30 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100',
  warning:
    'border-amber-500/40 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100',
  danger: '',
};

/**
 * A message in the flow of the page. Problems interrupt a screen reader
 * (`alert`); information waits its turn (`status`).
 */
export function Alert({ tone = 'info', className, ...rest }: AlertProps) {
  const assertive = tone === 'danger' || tone === 'warning';
  return (
    <ShadAlert
      role={assertive ? 'alert' : 'status'}
      variant={tone === 'danger' ? 'destructive' : 'default'}
      className={cn(TONE[tone], className)}
      {...rest}
    />
  );
}
