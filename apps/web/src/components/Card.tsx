import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import './card.css';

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
        'ui-card',
        interactive && 'ui-card--interactive',
        className,
      )}
      {...rest}
    />
  );
});
