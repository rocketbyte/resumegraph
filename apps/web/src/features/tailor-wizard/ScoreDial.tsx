import { useEffect, useId, useState } from 'react';
import {
  animate,
  m as motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { m } from '../../i18n/index.js';
import { cn } from '@/lib/utils';

/**
 * A match score as a dial (#140): the ring and the number move together, from
 * where the candidate was to where they are, and settle once. Only ever the
 * run's own figures — `from` is the original match (or nothing), `to` the one
 * being shown — so the motion tells the story without inventing a number.
 */
export function ScoreDial({
  from = 0,
  to,
  size = 112,
  label,
  delay = 0.2,
  onSettled,
  className,
}: {
  from?: number;
  to: number;
  size?: number;
  /** What the number means, for assistive technology. */
  label: string;
  delay?: number;
  onSettled?(): void;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const value = useMotionValue(reduce ? to : from);
  const [shown, setShown] = useState(reduce ? to : from);
  const length = useTransform(value, (v) => Math.max(0.001, v / 100));
  /* A fragment id `url(#…)` can reference: React's ids carry punctuation. */
  const id = `dial${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useEffect(() => {
    if (reduce) {
      value.set(to);
      setShown(to);
      onSettled?.();
      return;
    }
    const controls = animate(value, to, {
      duration: 1.5,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(Math.round(v)),
      onComplete: () => onSettled?.(),
    });
    return () => controls.stop();
    // Once per figure: a parent re-rendering must not replay the count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, reduce]);

  const stroke = Math.max(7, Math.round(size / 11));
  const r = (size - stroke) / 2;

  return (
    <div
      role="img"
      aria-label={m.score_label({ label, pct: to })}
      className={cn('relative grid shrink-0 place-items-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} aria-hidden="true" className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3d6ef0" />
            <stop offset="55%" stopColor="#7c5cf5" />
            <stop offset="100%" stopColor="#22b8e0" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-(--color-surface-3)"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke={`url(#${id})`}
          style={{ pathLength: length }}
        />
      </svg>
      <span
        aria-hidden="true"
        className="absolute font-heading font-semibold tracking-[-0.03em] tabular-nums"
        style={{ fontSize: size * 0.26 }}
      >
        {shown}
        <span className="text-[0.55em] font-medium text-(--color-text-muted)">
          %
        </span>
      </span>
    </div>
  );
}
