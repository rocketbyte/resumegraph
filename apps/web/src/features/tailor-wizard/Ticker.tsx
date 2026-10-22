import { useEffect, useState } from 'react';
import { AnimatePresence, m as motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * One line of what is happening, then the next, swapped softly. It stops on
 * the last line rather than looping: the lines are the order the work happens
 * in, and starting again would claim the work had restarted.
 *
 * Decorative to assistive technology — the step's heading already says what is
 * happening, and a line changing every few seconds would be read out each time.
 */
export function Ticker({
  lines,
  every = 2600,
  className,
}: {
  lines: string[];
  every?: number;
  className?: string;
}) {
  const [at, setAt] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (at >= lines.length - 1) return;
    const timer = setTimeout(() => setAt((i) => i + 1), every);
    return () => clearTimeout(timer);
  }, [at, lines.length, every]);

  return (
    <p
      aria-hidden="true"
      className={cn(
        'relative h-7 w-full overflow-hidden text-center',
        className,
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={at}
          className="absolute inset-x-0"
          initial={
            reduce ? { opacity: 0 } : { opacity: 0, y: 14, filter: 'blur(4px)' }
          }
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={
            reduce
              ? { opacity: 0 }
              : { opacity: 0, y: -14, filter: 'blur(4px)' }
          }
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        >
          {lines[at]}
        </motion.span>
      </AnimatePresence>
    </p>
  );
}
