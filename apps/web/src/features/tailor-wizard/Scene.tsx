import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** How much room a step takes: a choice, a form, or a page beside a panel. */
export type SceneWidth = 'narrow' | 'medium' | 'wide';

const WIDTH: Record<SceneWidth, string> = {
  narrow: 'max-w-[32.5rem]',
  medium: 'max-w-[45rem]',
  wide: 'max-w-6xl',
};

/**
 * One step's page (#152): an optional line above, a centred heading, at most one
 * line under it, the step, and its actions. One thing per screen, in one column.
 * The heading takes focus when the step appears, so a keyboard or screen-reader
 * user lands on the new step rather than on whatever control the previous one
 * left focused.
 */
export function Scene({
  eyebrow,
  title,
  lede,
  children,
  actions,
  width = 'narrow',
  compact = false,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  children?: ReactNode;
  /** The main action first, full width; quieter ones under it. */
  actions?: ReactNode;
  width?: SceneWidth;
  /** A long heading (a question): smaller and wider, so it takes fewer lines. */
  compact?: boolean;
  className?: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className={cn(
        'mx-auto flex w-full flex-col items-stretch gap-7 sm:pt-4 [@media(max-height:820px)]:gap-5 [@media(max-height:820px)]:pt-0',
        WIDTH[width],
        className,
      )}
    >
      <header
        className={cn(
          'mx-auto flex flex-col items-center gap-2.5 text-center',
          /* Wider than the step itself: it overflows both sides evenly, so a
             long question takes fewer lines while the card keeps its width. */
          compact
            ? 'w-[min(52rem,calc(100vw-2rem))] max-w-none gap-2 self-center'
            : 'max-w-[37.5rem]',
        )}
      >
        {eyebrow}
        <h1
          ref={heading}
          tabIndex={-1}
          className={cn(
            'font-heading leading-[1.24] font-bold tracking-[-0.025em] text-balance outline-none',
            compact
              ? 'text-[1.625rem] leading-[1.3] max-sm:text-[1.375rem]'
              : 'text-[2.125rem] max-sm:text-[1.75rem] [@media(max-height:820px)]:text-[1.75rem]',
          )}
        >
          {title}
        </h1>
        {lede && (
          <p className="text-base text-(--color-text-muted) text-pretty">
            {lede}
          </p>
        )}
      </header>
      {children}
      {actions && <footer className="flex flex-col gap-4">{actions}</footer>}
    </div>
  );
}

/** The white card a step's choices sit in. */
export function SceneCard({
  children,
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden rounded-xl border bg-card',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** Quiet links under the main action, centred. */
export function SceneLinks({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-sm font-semibold">
      {children}
    </div>
  );
}
