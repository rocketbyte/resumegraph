import { m } from '../i18n/index.js';
import { cn } from '@/lib/utils';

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
      className={cn(
        'relative inline-flex flex-none items-center justify-center',
        className,
      )}
      style={{ width: size, height: size }}
      role="img"
      aria-label={m.score_label({ label, pct })}
    >
      <svg width={size} height={size} aria-hidden="true">
        <circle
          className="stroke-(--color-surface-4)"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="transparent"
          strokeWidth={stroke}
        />
        <circle
          className="stroke-(--color-accent) transition-[stroke-dashoffset] duration-(--dur-slow) ease-(--ease-out)"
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
      <span
        className="absolute font-heading text-(length:--text-lg) font-bold"
        aria-hidden="true"
      >
        {pct}%
      </span>
    </div>
  );
}
