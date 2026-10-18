import { cn } from '@/lib/utils';

/*
 * The document library's two layouts, shared by resumes and cover letters so
 * one library never looks like two.
 *
 * GRID: a card per document. The title is the link and stretches over the card
 * with a pseudo-element, so the whole card opens the document while its menu
 * stays a legitimate sibling; the focus ring is drawn on the card, around what
 * is going to open.
 */
const OPEN_FOCUS =
  'has-[[data-slot=card-open]:focus-visible]:outline-2 has-[[data-slot=card-open]:focus-visible]:outline-offset-2 has-[[data-slot=card-open]:focus-visible]:outline-(--color-focus-ring)';

export const LIBRARY = 'grid gap-(--space-6)';
export const LIBRARY_GROUP = 'grid gap-(--space-3)';
export const LIBRARY_GROUP_TITLE =
  'mb-(--space-2) flex items-center gap-(--space-2) text-(length:--text-xs) font-semibold tracking-(--tracking-caps) text-(--color-text-subtle) uppercase';
export const LIBRARY_GROUP_COUNT =
  'rounded-(--radius-full) bg-(--color-surface-2) px-(--space-2) text-(length:--text-xs) tracking-[0] text-(--color-text-muted)';
export const CARD_LIST =
  'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-(--space-3) p-0';

export const DOC_CARD = `relative flex h-full flex-col gap-(--space-2) p-(--space-3) ${OPEN_FOCUS}`;
export const DOC_OPEN =
  "text-inherit no-underline after:absolute after:inset-0 after:z-0 after:content-['']";
export const DOC_PREVIEW =
  'relative aspect-[8.5/4.5] overflow-hidden rounded-(--radius-md) border border-(--color-border)';
export const DOC_SCORE = 'absolute top-(--space-3) right-(--space-3)';
export const DOC_TITLE = 'line-clamp-2 text-(length:--text-sm) font-semibold';
export const DOC_META = 'text-(length:--text-xs) text-(--color-text-muted)';
export const DOC_FOOT =
  'mt-auto flex items-center gap-(--space-2) border-t border-(--color-border) pt-(--space-2)';

/* The one action slot on a card or row: a link or a button, drawn alike. */
export const QUICK_ACTION =
  'relative z-1 ms-auto inline-flex h-[28px] cursor-pointer appearance-none items-center gap-[6px] rounded-(--radius-sm) bg-transparent px-[8px] text-[0.75rem] font-semibold whitespace-nowrap text-(--color-text-muted) no-underline transition-[background,color] duration-(--dur-fast) ease-(--ease-out) hover:bg-(--color-surface-2) hover:text-(--color-accent) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)';

/* The new-document tile, at the head of the grid. */
export const NEW_CARD = cn(
  DOC_CARD,
  'group/new border-dashed border-(--color-accent-line) bg-transparent bg-[linear-gradient(180deg,var(--color-accent-tint)_0%,var(--color-surface)_62%)] hover:border-(--color-accent)',
);
export const NEW_BUTTON =
  'flex flex-1 cursor-pointer flex-col gap-(--space-3) bg-transparent p-0 text-left text-inherit focus-visible:rounded-(--radius-md) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-focus-ring) disabled:cursor-progress';
export const NEW_PAGE = cn(
  DOC_PREVIEW,
  'grid w-full place-items-center self-stretch border-dashed border-(--color-accent-line) bg-(--color-surface) group-hover/new:border-(--color-accent)',
);
export const NEW_MARK =
  'inline-flex size-[52px] items-center justify-center rounded-[999px] border border-(--color-accent-line) bg-(--color-accent-tint) text-(--color-accent) transition-[background,scale] duration-(--dur-fast) ease-(--ease-out) group-hover/new:scale-106 group-hover/new:bg-(--color-accent-surface) motion-reduce:transition-none motion-reduce:group-hover/new:scale-100';
export const NEW_LABEL = 'font-semibold';
export const NEW_LEDE =
  'text-[0.8125rem] leading-[1.45] text-(--color-text-subtle)';
const ALT =
  'inline-flex items-center justify-center gap-[6px] text-[0.75rem] font-semibold text-(--color-text-muted) no-underline hover:text-(--color-accent) focus-visible:rounded-(--radius-sm) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)';
export const NEW_ALT = `${ALT} mt-auto border-t border-(--color-border) pt-(--space-3)`;

/*
 * LIST: a row per document, in one panel with hairlines between. The row's
 * corners follow the panel's at its ends.
 */
export const ROW_LIST =
  'm-0 list-none rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-0 *:not-first:border-t *:not-first:border-(--color-border) [&>li:first-child>*]:rounded-t-(--radius-xl) [&>li:last-child>*]:rounded-b-(--radius-xl)';
export const ROW =
  'relative grid min-h-14 grid-cols-[2rem_minmax(0,1fr)_8rem_7.5rem_6.5rem_9.5rem] items-center gap-(--space-4) px-(--space-4) py-(--space-2) transition-[background] duration-(--dur-fast) ease-(--ease-out) hover:bg-(--color-surface-2) has-[[data-slot=row-open]:focus-visible]:outline-2 has-[[data-slot=row-open]:focus-visible]:-outline-offset-2 has-[[data-slot=row-open]:focus-visible]:outline-(--color-focus-ring) max-[48rem]:min-h-13 max-[48rem]:grid-cols-[2rem_minmax(0,1fr)_auto_auto] max-[48rem]:gap-(--space-3)';
export const ROW_NEW = cn(
  ROW,
  'grid-cols-[minmax(0,1fr)_auto] max-[48rem]:grid-cols-[minmax(0,1fr)]',
);
export const ROW_THUMB =
  'w-8 overflow-hidden rounded-[4px] border border-(--color-border)';
export const ROW_MAIN = 'grid min-w-0 gap-[2px]';
export const ROW_TITLE =
  'overflow-hidden text-(length:--text-sm) font-semibold text-ellipsis whitespace-nowrap text-(--color-text) no-underline';
export const ROW_OPEN = `${ROW_TITLE} after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] focus-visible:outline-none`;
export const ROW_SUB =
  'overflow-hidden text-(length:--text-xs) text-ellipsis whitespace-nowrap text-(--color-text-muted)';
export const ROW_SCORE = 'max-[48rem]:hidden';
export const ROW_STATUS = 'max-[48rem]:empty:hidden';
export const ROW_DATE =
  'text-(length:--text-sm) whitespace-nowrap text-(--color-text-muted) tabular-nums max-[48rem]:hidden';
/* On a phone the row's action keeps its icon and drops its words. */
export const ROW_ACTIONS =
  'relative z-1 flex items-center justify-end gap-(--space-2) max-[48rem]:[&_[data-slot=quick-action]]:gap-0 max-[48rem]:[&_[data-slot=quick-action]]:text-[0px]';
export const ROW_NEW_BUTTON =
  "flex min-w-0 cursor-pointer items-center gap-(--space-4) bg-transparent p-0 text-left after:absolute after:inset-0 after:rounded-[inherit] after:content-['']";
export const ROW_NEW_MARK =
  'inline-flex size-8 flex-none items-center justify-center rounded-(--radius-sm) border border-dashed border-(--color-accent-line) text-(--color-accent)';
export const ROW_ALT = `${ALT} relative z-1 justify-self-end max-[48rem]:hidden`;
