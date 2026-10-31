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
   * The section's own icon, quiet above the title. The buddy is not drawn
   * here: it belongs to the coach and the waits, not to every empty list (#144).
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

/** Nothing here yet: what goes here, and how to start — drawn by shadcn/ui. */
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
      className={cn('md:-translate-x-2.5', className)}
      {...(tailors && { 'data-tailors': '' })}
    >
      <EmptyHeader>
        {Icon && (
          <EmptyMedia
            variant="icon"
            className="bg-(--color-selected) text-(--color-accent-ink)"
          >
            <Icon aria-hidden stroke={1.75} />
          </EmptyMedia>
        )}
        <Title className="font-heading text-lg font-medium tracking-tight">
          {title}
        </Title>
        <EmptyDescription>{children}</EmptyDescription>
      </EmptyHeader>
      {steps && (
        <ol className="m-0 grid w-fit max-w-lg list-none gap-2 p-0 text-left text-sm text-(--color-text-muted)">
          {steps.map((step, index) => (
            <li key={step} className="flex items-start gap-2.5">
              <span
                aria-hidden
                className="grid size-5 shrink-0 place-items-center rounded-full bg-(--color-selected) text-xs font-semibold text-(--color-accent-ink)"
              >
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      )}
      {action && <EmptyContent>{action}</EmptyContent>}
      {footnote && <p className="text-xs text-muted-foreground">{footnote}</p>}
    </Empty>
  );
}
