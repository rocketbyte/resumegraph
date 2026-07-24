import type { CSSProperties } from 'react';
import { cx } from './cx.js';

export interface SpinnerProps {
  /** Accessible label; visually hidden. */
  label?: string;
  /** CSS size (e.g. "1.5rem"). Scales with font-size by default. */
  size?: string;
  className?: string;
}

/** Indeterminate loading indicator with an accessible status label. */
export function Spinner({ label = 'Loading', size, className }: SpinnerProps) {
  const style = size ? ({ fontSize: size } as CSSProperties) : undefined;
  return (
    <span role="status" className={cx(className)} style={style}>
      <span className="ui-spinner" aria-hidden="true" />
      <span className="ui-visually-hidden">{label}</span>
    </span>
  );
}
