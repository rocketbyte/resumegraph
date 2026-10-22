import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * One step's page: its heading, a line saying what it is for, the step itself,
 * and its actions at the foot. The heading takes focus when the step appears,
 * so a keyboard or screen-reader user lands on the new step rather than on
 * whatever control the previous one left focused.
 */
export function Scene({
  title,
  lede,
  children,
  actions,
  wide = false,
  className,
}: {
  title: ReactNode;
  lede?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  /** The analysis and the template need the room; the inputs do not. */
  wide?: boolean;
  className?: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className={cn(
        'mx-auto flex w-full flex-col gap-6',
        wide ? 'max-w-7xl' : 'max-w-2xl',
        className,
      )}
    >
      <header className="flex flex-col gap-2 text-center">
        <h1
          ref={heading}
          tabIndex={-1}
          className="font-heading text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance outline-none max-sm:text-2xl"
        >
          {title}
        </h1>
        {lede && (
          <p className="mx-auto max-w-xl text-(--color-text-muted) text-pretty">
            {lede}
          </p>
        )}
      </header>
      {children}
      {actions && (
        <footer className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {actions}
        </footer>
      )}
    </div>
  );
}
