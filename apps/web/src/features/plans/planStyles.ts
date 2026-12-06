import { cn } from '@/lib/utils';

/*
 * The plan card, shared by the plans and the buy-outright card so the two read
 * as one row. Emphasis is a border, not a size: the featured card stays
 * comparable to the one beside it.
 */
export function planCard(featured = false): string {
  return cn(
    'relative flex flex-col gap-(--space-4) rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-5) shadow-(--shadow-md) transition-[transform,box-shadow] duration-160 ease-[ease] hover:border-(--color-border-hover) motion-reduce:transition-none',
    featured && 'border-[1.5px] border-(--color-accent)',
  );
}

export const INCLUDE_ITEM =
  'grid grid-cols-[1.1rem_1fr] items-start gap-(--space-2) leading-[1.55]';

/* Green ticks say "included"; the accent is spent on the featured card alone. */
export function includeIcon(featured = false): string {
  return cn(
    'mt-[0.05em] box-content size-[0.65rem] rounded-(--radius-full) bg-(--color-success-weak) p-[0.225rem] text-(--color-success-ink)',
    featured && 'bg-(--color-accent-weak) text-(--color-accent)',
  );
}
