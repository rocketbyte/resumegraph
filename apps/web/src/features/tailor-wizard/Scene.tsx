import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { IconCheck, type Icon as TablerIcon } from '@tabler/icons-react';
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

const TILE =
  'grid size-10 shrink-0 place-items-center rounded-xl transition-[background,color,box-shadow] duration-(--dur-fast) ' +
  'bg-[linear-gradient(145deg,oklch(0.975_0.018_var(--h)),oklch(0.93_0.045_var(--h)))] text-[oklch(0.45_0.12_var(--h))] shadow-[inset_0_0_0_1px_oklch(0.6_0.1_var(--h)/0.16)] ' +
  'dark:bg-[linear-gradient(145deg,oklch(0.34_0.06_var(--h)),oklch(0.28_0.05_var(--h)))] dark:text-[oklch(0.85_0.09_var(--h))] dark:shadow-[inset_0_0_0_1px_oklch(0.7_0.1_var(--h)/0.22)]';

const TILE_ON =
  'bg-[linear-gradient(145deg,oklch(0.58_0.13_var(--h)),oklch(0.46_0.13_var(--h)))] text-white shadow-[0_4px_12px_-4px_oklch(0.48_0.13_var(--h)/0.55)] ' +
  'dark:bg-[linear-gradient(145deg,oklch(0.66_0.12_var(--h)),oklch(0.54_0.12_var(--h)))] dark:text-white dark:shadow-none';

/**
 * One row of a step's choice list (a radio): a tinted tile, a title and a
 * hint, and a check on the chosen row. A tile is a soft tint of its hue at
 * rest and fills with it when chosen.
 */
export function SceneChoice({
  name,
  hue,
  icon: Icon,
  title,
  hint,
  badge,
  selected,
  onSelect,
}: {
  /** The radio group's name. */
  name: string;
  /** The tile's hue (an oklch angle). */
  hue: number;
  icon: TablerIcon;
  title: string;
  hint: ReactNode;
  /** A short tag beside the title, such as "Recommended". */
  badge?: ReactNode;
  selected: boolean;
  onSelect(): void;
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-4 px-5 py-4 transition-colors duration-(--dur-fast) hover:bg-(--color-surface-2) has-focus-visible:bg-(--color-surface-2) has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-(--color-focus-ring)',
        selected &&
          'bg-(--color-accent-surface) hover:bg-(--color-accent-surface)',
      )}
    >
      <input
        type="radio"
        name={name}
        className="sr-only"
        checked={selected}
        onChange={onSelect}
      />
      <span
        aria-hidden="true"
        className={cn(TILE, selected && TILE_ON)}
        style={{ '--h': hue } as CSSProperties}
      >
        <Icon size={20} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold">{title}</span>
          {badge && (
            <span className="rounded-full bg-(--color-accent-weak) px-2 py-px text-xs font-semibold text-(--color-accent-ink)">
              {badge}
            </span>
          )}
        </span>
        <span className="text-sm text-(--color-text-muted)">{hint}</span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'grid size-5.5 shrink-0 place-items-center rounded-full border-2 border-(--color-border-strong)',
          selected &&
            'border-(--color-accent) bg-(--color-accent) text-(--color-on-accent)',
        )}
      >
        {selected && <IconCheck size={13} stroke={3} />}
      </span>
    </label>
  );
}
