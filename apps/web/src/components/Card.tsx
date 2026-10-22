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
        'rounded-xl border border-(--color-border) bg-(--color-surface) p-(--space-5)',
        interactive &&
          'cursor-pointer transition-[translate,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_14px_30px_-16px_rgb(15_23_42/0.3)] motion-safe:hover:-translate-y-[2px]',
        className,
      )}
      {...rest}
    />
  );
});
