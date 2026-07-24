import type { HTMLAttributes } from 'react';
import { cx } from './cx.js';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
}

/** Inline message block. Danger/warning announce assertively; others politely. */
export function Alert({ tone = 'info', className, ...rest }: AlertProps) {
  const assertive = tone === 'danger' || tone === 'warning';
  return (
    <div
      role={assertive ? 'alert' : 'status'}
      className={cx('ui-alert', `ui-alert--${tone}`, className)}
      {...rest}
    />
  );
}
