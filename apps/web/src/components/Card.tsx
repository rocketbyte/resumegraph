import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Adds hover lift + pointer affordance for clickable cards. */
  interactive?: boolean;
}

/** Surface container: rounded, subtly elevated, bordered. */
export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { interactive, className, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'rounded-lg border border-(--color-border) bg-(--color-surface) p-(--space-5) shadow-(--shadow-sm)',
        interactive &&
          'cursor-pointer transition-[translate,box-shadow] duration-(--dur-base) ease-(--ease-out) hover:-translate-y-[2px] hover:shadow-(--shadow-md)',
        className,
      )}
      {...rest}
    />
  );
});
