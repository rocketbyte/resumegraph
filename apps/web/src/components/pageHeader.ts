/*
 * The page header every top-level screen opens with: the title, a lede, and
 * the screen's tools at the far end.
 *
 * On wide screens a library's header holds still while its cards scroll:
 * sticky against the shell's scrollport, pulled out over the routed padding
 * and given it back, so it renders on the same line and covers the cards from
 * its top edge once pinned.
 */
export const PAGE_HEAD =
  'flex flex-wrap items-center justify-between gap-(--space-4) min-[901px]:sticky min-[901px]:top-0 min-[901px]:z-3 min-[901px]:-mx-(--space-5) min-[901px]:-mt-(--space-6) min-[901px]:-mb-(--space-4) min-[901px]:bg-(--color-bg) min-[901px]:px-(--space-5) min-[901px]:pt-(--space-6) min-[901px]:pb-(--space-4)';

export const PAGE_TITLE =
  'text-(length:--text-2xl) font-bold tracking-(--tracking-snug)';

export const PAGE_LEDE = 'mt-(--space-2) text-(--color-text-muted)';

export const PAGE_TOOLS = 'flex flex-wrap items-center gap-(--space-3)';

/* "Back to my documents", set in the lede's sentence. */
export const PAGE_BACK =
  'cursor-pointer bg-transparent p-0 text-(--color-accent) hover:underline';
