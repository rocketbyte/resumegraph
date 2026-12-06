import { useEffect, useState } from 'react';
import { m } from '../i18n/index.js';
import { cn } from '@/lib/utils';

export interface ScoreRingProps {
  /** 0–100. */
  value: number;
  size?: number;
  /** What the number means, for assistive tech. */
  label: string;
  className?: string;
  /** Count up from zero once (#146); holds still under reduced motion. */
  animate?: boolean;
  /** Colour by band — green from 85, accent from 50, amber below — softened toward their inks, on a tinted track. */
  toned?: boolean;
}

/** Circular percentage indicator: the review step's match score, an assessment's score. */
export function ScoreRing({
  value,
  size = 80,
  label,
  className,
  animate = false,
  toned = false,
}: ScoreRingProps) {
  const pct = Math.max(0, Math.min(100, value));
  const shown = useCountUp(pct, animate);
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
          className={
            toned
              ? 'stroke-(--color-accent-track)'
              : 'stroke-(--color-surface-4)'
          }
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="transparent"
          strokeWidth={stroke}
        />
        <circle
          className={cn(
            'stroke-(--color-accent) transition-[stroke-dashoffset] duration-(--dur-slow) ease-(--ease-out)',
            toned &&
              pct >= 85 &&
              'stroke-[color-mix(in_oklab,var(--color-success)_60%,var(--color-success-ink))]',
            toned &&
              pct < 50 &&
              'stroke-[color-mix(in_oklab,var(--color-warning)_70%,var(--color-warning-ink))]',
            animate && 'transition-none',
          )}
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="transparent"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span
        className="absolute font-heading text-(length:--text-lg) font-extrabold tabular-nums"
        style={size < 72 ? { fontSize: Math.max(11, size * 0.26) } : undefined}
        aria-hidden="true"
      >
        {Math.round(shown)}%
      </span>
    </div>
  );
}

function useCountUp(target: number, animate: boolean): number {
  const [value, setValue] = useState(animate ? 0 : target);
  useEffect(() => {
    const still =
      !animate ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (still) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1100);
      setValue(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, animate]);
  return value;
}
