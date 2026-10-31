/*
 * The shell's content column, shared by the app and the guest pages.
 *
 * The scrollport is the body, not the window. The main column is what the
 * screens render into, and it recognises a few of them by 'data-slot': the
 * editor takes the full height and scrolls inside itself, a docked side panel
 * reserves its width, and a page-level wait centres in the column rather than
 * pushing it to a full window height.
 */
export const SHELL_BODY =
  'flex min-h-0 min-w-0 flex-col overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-gutter:stable] min-[60.0625rem]:has-[[data-slot=designer]]:min-h-0 min-[60.0625rem]:has-[[data-slot=designer]]:overflow-hidden';

/* The screen's own floating actions, docked top right; nothing when empty. */
export const SCREEN_ACTIONS =
  'sticky top-(--space-4) z-44 ms-auto mt-(--space-4) me-(--space-5) -mb-(--space-4) flex w-fit items-center justify-end gap-(--space-2) rounded-(--radius-full) border border-(--color-border) bg-(--panel-glass-bg) p-(--space-2) shadow-(--shadow-md) [backdrop-filter:var(--panel-blur)] empty:hidden';

/*
 * Every page settles in as it mounts. Each route's root is a direct child of
 * the main column, so one rule here covers every screen — and only screens:
 * a banner above them or a wait in their place is left to its own timing. A
 * reader who asked for less motion gets a fade only.
 *
 * A page with a docked panel only ever fades. A transform on an ancestor makes
 * it the containing block of everything `fixed` inside, so for the length of
 * the rise the panel is placed against the page rather than the window — over
 * the document — and snaps to its edge when the animation ends.
 */
export const PAGE_ARRIVAL = [
  'motion-safe:[&>:not([data-slot=loading-state],[data-slot=alert],:has([data-slot=side-panel],[data-slot=side-column]))]:animate-page-in',
  'motion-reduce:[&>:not([data-slot=loading-state],[data-slot=alert])]:animate-page-fade',
  '[&>:has([data-slot=side-panel],[data-slot=side-column])]:animate-page-fade',
].join(' ');

export const SHELL_MAIN = [
  'relative mx-auto flex w-full max-w-(--container-wide) flex-[1_0_auto] flex-col px-(--space-5) py-(--space-6)',
  'has-[[data-slot=side-panel]]:pe-[calc(var(--side-panel-w)+var(--side-panel-gutter))]',
  'has-[[data-slot=profile-retention]]:[--side-panel-reserve:62px]',
  'min-[901px]:has-[>[data-slot=page]>[data-slot=preview-head]]:pt-0',
  // A wait directly in the column, or in a page that holds only it.
  '[&>[data-slot=loading-state]]:pointer-events-none [&>[data-slot=loading-state]]:absolute [&>[data-slot=loading-state]]:inset-0 [&>[data-slot=loading-state]]:min-h-0 [&>[data-slot=loading-state]]:pb-[calc(var(--space-6)+var(--topbar-h))]',
  '[&>*>[data-slot=loading-state]]:pointer-events-none [&>*>[data-slot=loading-state]]:absolute [&>*>[data-slot=loading-state]]:inset-0 [&>*>[data-slot=loading-state]]:min-h-0 [&>*>[data-slot=loading-state]]:pb-[calc(var(--space-6)+var(--topbar-h))]',
  '[&>:has([data-slot=loading-state])]:min-h-0 [&>:has([data-slot=loading-state])]:flex-1',
  // The editor: sized by the window, its contents scroll.
  'has-[[data-slot=designer]]:pt-(--space-3) min-[60.0625rem]:has-[[data-slot=designer]]:min-h-0 min-[60.0625rem]:has-[[data-slot=designer]]:flex-[1_1_0] min-[60.0625rem]:has-[[data-slot=designer]]:overflow-hidden min-[60.0625rem]:has-[[data-slot=designer]]:[&>[data-slot=page]]:min-h-0 min-[60.0625rem]:has-[[data-slot=designer]]:[&>[data-slot=page]]:flex-1',
].join(' ');

/*
 * What the rail hides when it collapses — labels, headings, the brand's name,
 * the plan's line — fades rather than vanishing, and nothing beside it moves:
 * the rail keeps one layout and only its width changes. Out first and quickly
 * as the rail narrows; back in a beat after it opens, once there is room.
 * `invisible` follows the fade so hidden text takes no focus.
 */
export const RAIL_FADE =
  'whitespace-nowrap transition-[opacity,visibility] delay-100 duration-150 ease-out group-data-[collapsible=icon]:invisible group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]:delay-0 group-data-[collapsible=icon]:duration-75';
