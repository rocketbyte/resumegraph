import { m } from '../i18n/index.js';
import { cn } from '@/lib/utils';
import './score-ring.css';

export interface ScoreRingProps {
  /** 0–100. */
  value: number;
  size?: number;
  /** What the number means, for assistive tech. */
  label: string;
  className?: string;
}

/** Circular percentage indicator (the review step's match score). */
export function ScoreRing({
  value,
  size = 80,
  label,
  className,
}: ScoreRingProps) {
  const pct = Math.max(0, Math.min(100, value));
  const stroke = Math.max(6, Math.round(size / 10));
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;

  return (
    <div
      className={cn('ui-score-ring', className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={m.score_label({ label, pct })}
    >
      <svg width={size} height={size} aria-hidden="true">
        <circle
          className="ui-score-ring__track"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="transparent"
          strokeWidth={stroke}
        />
        <circle
          className="ui-score-ring__value"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="transparent"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ui-score-ring__text" aria-hidden="true">
        {pct}%
      </span>
    </div>
  );
}
