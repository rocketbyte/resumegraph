import { Icon } from '../ui/index.js';
import { useSidebarCollapse } from './SidebarCollapse.js';
import { m } from '../i18n/index.js';

/**
 * The controls that used to live in the top bar, now placed against the thing
 * each one acts on.
 *
 * The bar was a full-width band on every authenticated screen carrying four
 * controls, and the workspace paid its height on all of them — including the
 * editor, where the row of chrome is a row the resume is pushed down by. Its
 * contents did not need a band: search and the create action belong beside the
 * navigation (they are in the sidebar now), the account menu belongs on the
 * identity it opens, and the two remaining controls are these.
 */

export interface RailToggleProps {
  /** Rendered inside the sidebar, docked to its trailing edge. */
  id?: string;
}

/**
 * Collapse / expand, sitting astride the sidebar's own trailing edge.
 *
 * Attached to the panel it moves rather than floating near it: the control is
 * ON the edge that the click moves, so its meaning needs no icon literacy. It
 * rides that edge when the rail collapses, which is what keeps a collapsed
 * sidebar from being a trap for someone who does not know the shortcut.
 *
 * Placement — which edge, and where along it — is `.shell__rail-toggle`'s, and
 * the arithmetic is written down there.
 */
export function RailToggle({ id }: RailToggleProps) {
  const { collapsed, toggle } = useSidebarCollapse();
  return (
    <button
      id={id}
      type="button"
      className="shell__rail-toggle"
      aria-label={
        collapsed ? m.shell_expand_sidebar() : m.shell_collapse_sidebar()
      }
      aria-expanded={!collapsed}
      aria-controls="shell-sidebar"
      title={`${collapsed ? m.shell_expand_sidebar() : m.shell_collapse_sidebar()} (⌘B)`}
      onClick={toggle}
    >
      {/*
        One glyph for both directions, per the decision recorded on `left_panel`
        itself: which way it would go is in the label, and a chevron that flips
        is a smaller target for the same information.
      */}
      <Icon name="left_panel" size={18} />
    </button>
  );
}

export interface DrawerToggleProps {
  onToggle: () => void;
  open: boolean;
}

/**
 * The narrow-viewport drawer toggle, floating over the content.
 *
 * A different control for a different sidebar — on a narrow viewport the rail
 * does not collapse, it slides away entirely — and exactly one of the two is
 * ever on screen. It floats because there is no longer a band to sit in, and
 * because reserving a row of height on a phone to hold one button is the trade
 * this change exists to stop making.
 */
export function DrawerToggle({ onToggle, open }: DrawerToggleProps) {
  return (
    <button
      type="button"
      className="shell__drawer-toggle"
      aria-label={open ? m.shell_close_navigation() : m.shell_open_navigation()}
      aria-expanded={open}
      aria-controls="shell-sidebar"
      onClick={onToggle}
    >
      <Icon name="menu" size={20} />
    </button>
  );
}
