import type { ReactNode } from 'react';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from '@/components/ui/empty';
import { cn } from '@/lib/utils';
import { Buddy, type BuddyMood } from '@/components/buddy/Buddy';

export interface EmptyStateProps {
  /** Avo's scene for this screen; it waves unless the screen has its own. */
  mood?: BuddyMood;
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
  mood = 'wave',
  title,
  children,
  action,
  footnote,
  as: Title = 'h2',
  className,
}: EmptyStateProps) {
  return (
    <Empty className={cn('border border-dashed', className)}>
      <EmptyHeader>
        <EmptyMedia>
          <Buddy mood={mood} size={104} />
        </EmptyMedia>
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
