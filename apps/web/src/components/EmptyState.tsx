import type { ReactNode } from 'react';
import type { Icon as TablerIcon } from '@tabler/icons-react';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from '@/components/ui/empty';

export interface EmptyStateProps {
  /**
   * The section's own icon, quiet above the title. The buddy is not drawn
   * here: it belongs to the coach and the waits, not to every empty list (#144).
   */
  icon?: TablerIcon;
  title: string;
  /** What the empty space is for, in a sentence. */
  children: ReactNode;
  /** The way out of it. */
  action?: ReactNode;
  footnote?: ReactNode;
  /** `h1` when the empty state is the whole screen. */
  as?: 'h1' | 'h2';
  className?: string;
}

/** Nothing here yet: what goes here, and how to start — drawn by shadcn/ui. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  footnote,
  as: Title = 'h2',
  className,
}: EmptyStateProps) {
  return (
    <Empty className={className}>
      <EmptyHeader>
        {Icon && (
          <EmptyMedia variant="icon">
            <Icon aria-hidden stroke={1.75} />
          </EmptyMedia>
        )}
        <Title className="font-heading text-lg font-medium tracking-tight">
          {title}
        </Title>
        <EmptyDescription>{children}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
      {footnote && <p className="text-xs text-muted-foreground">{footnote}</p>}
    </Empty>
  );
}
