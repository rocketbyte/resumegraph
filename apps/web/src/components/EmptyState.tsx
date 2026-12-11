import type { ReactNode } from 'react';
import type { Icon as TablerIcon } from '@tabler/icons-react';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from '@/components/ui/empty';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  /**
   * The section's own icon, in the blue circle above the title.
   */
  icon?: TablerIcon;
  title: string;
  /** What the empty space is for, in a sentence. */
  children: ReactNode;
  /** How to start, when it takes more than the one action. Three at most. */
  steps?: readonly string[];
  /** The way out of it. */
  action?: ReactNode;
  footnote?: ReactNode;
  /** Its action is tailoring, so the floating button stands down. */
  tailors?: boolean;
  /** `h1` when the empty state is the whole screen. */
  as?: 'h1' | 'h2';
  className?: string;
}

/*
 * The card the message sits on: the page's surface, lifted by the same soft
 * shadow as the navigation rail. Plain, so the one point of colour is the icon.
 */
const CARD =
  'flex w-full max-w-md flex-col items-center gap-6 rounded-(--radius-2xl) border border-(--color-border) bg-(--color-surface) px-8 pt-10 pb-8 shadow-[var(--shadow-sm),var(--shadow-md)]';

/*
 * The icon: the product's blue on its light tint, in a circle set inside a
 * fainter ring of the same blue. One hue throughout.
 */
const TILE =
  "mb-2 size-12 rounded-full bg-(--color-brand-weak) text-(--color-brand) ring-[10px] ring-[color-mix(in_oklab,var(--color-brand)_4%,var(--color-surface))] [&_svg:not([class*='size-'])]:size-6";

/**
 * Nothing here yet: what goes here, and how to start.
 *
 * One card, centred in what is left of the page: the section's icon in a
 * blue circle, the title, a sentence on what the space is for, the steps (when
 * there are any) as a short numbered list on a quiet panel, then the way out.
 * Every screen's empty state is this component, so they all read the same.
 */
export function EmptyState({
  icon: Icon,
  title,
  children,
  steps,
  action,
  footnote,
  tailors,
  as: Title = 'h2',
  className,
}: EmptyStateProps) {
  return (
    <Empty
      // Half the shell's extra start padding, so it centres on the page.
      className={cn('p-6 md:-translate-x-2.5 md:p-12', className)}
      {...(tailors && { 'data-tailors': '' })}
    >
      <div className={CARD}>
        <EmptyHeader className="gap-2">
          {Icon && (
            <EmptyMedia variant="icon" className={TILE}>
              <Icon aria-hidden stroke={1.75} />
            </EmptyMedia>
          )}
          <Title className="font-heading text-xl font-semibold tracking-[-0.015em] text-(--color-text)">
            {title}
          </Title>
          <EmptyDescription className="text-(--color-text-muted)">
            {children}
          </EmptyDescription>
        </EmptyHeader>
        {steps && (
          <ol className="m-0 grid w-full list-none gap-0 rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface-2) p-0 text-left text-sm text-(--color-text)">
            {steps.map((step, index) => (
              <li
                key={step}
                className="flex items-center gap-3 border-(--color-border) px-4 py-3 not-last:border-b"
              >
                <span
                  aria-hidden
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-(--color-brand) text-xs font-semibold text-(--color-on-brand)"
                >
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        )}
        {action && <EmptyContent className="max-w-none">{action}</EmptyContent>}
        {footnote && (
          <p className="-mt-2 text-xs text-(--color-text-subtle)">{footnote}</p>
        )}
      </div>
    </Empty>
  );
}
