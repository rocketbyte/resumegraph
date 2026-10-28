/*
 * A screen's page: a column of its parts, as tall as the screen so an empty
 * state centres in what is left, and centred in the shell at a reading width
 * (#143) so a wide window grows margins rather than stretching rows. An `h2`
 * directly in it takes the page's heading size unless it says otherwise
 * (`:where()` keeps that weaker than any utility on the heading itself).
 * `data-slot="page"` is what the shell reads to recognise a page.
 */
export const PAGE =
  'mx-auto flex w-full max-w-(--container-max) flex-1 flex-col gap-(--space-5) [:where(&)_h2]:mb-(--space-2) [:where(&)_h2]:text-(length:--text-lg) [:where(&)_h2]:font-semibold';

/* For a screen that works across the width — the editor, the board. */
export const PAGE_WIDE = 'max-w-(--container-wide)';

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
  'flex flex-wrap items-center justify-between gap-(--space-4) min-[901px]:sticky min-[901px]:top-0 min-[901px]:z-3 min-[901px]:-mx-(--space-5) min-[901px]:-mt-(--space-6) min-[901px]:-mb-(--space-4) min-[901px]:bg-[color-mix(in_oklab,var(--color-bg)_78%,transparent)] min-[901px]:backdrop-blur-md min-[901px]:px-(--space-5) min-[901px]:pt-(--space-6) min-[901px]:pb-(--space-4)';

export const PAGE_TITLE =
  'text-[1.5rem] leading-[1.2] font-semibold tracking-[-0.015em]';

/* One line under the title, the same on every screen: its count, or what it shows. */
export const PAGE_LEDE = 'mt-1 text-sm text-(--color-text-muted)';

export const PAGE_TOOLS = 'flex flex-wrap items-center gap-(--space-3)';

/* "Back to my documents", set in the lede's sentence. */
export const PAGE_BACK =
  'cursor-pointer bg-transparent p-0 text-(--color-accent) hover:underline';
