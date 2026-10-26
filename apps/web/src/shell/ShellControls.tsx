import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconMenu2,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { useSidebar } from '@/components/ui/sidebar';
import { useSidebarCollapse } from './SidebarCollapse.js';
import { m } from '../i18n/index.js';

/**
 * One control for the rail: on a wide screen it collapses and expands it
 * (⌘/Ctrl+B does the same), on a phone it opens the navigation sheet. The
 * glyph points the way the rail will move, and the label says it in words.
 */
export function ShellToggle({ className }: { className?: string }) {
  const { collapsed, toggle } = useSidebarCollapse();
  const { isMobile, openMobile, setOpenMobile } = useSidebar();

  if (isMobile) {
    return (
      <Button
        variant="outline"
        size="icon-sm"
        className={className}
        aria-label={
          openMobile ? m.shell_close_navigation() : m.shell_open_navigation()
        }
        aria-expanded={openMobile}
        aria-controls="shell-sidebar"
        onClick={() => setOpenMobile(!openMobile)}
      >
        <IconMenu2 />
      </Button>
    );
  }

  const label = collapsed
    ? m.shell_expand_sidebar()
    : m.shell_collapse_sidebar();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={className}
      aria-label={label}
      title={`${label} (⌘B)`}
      aria-expanded={!collapsed}
      aria-controls="shell-sidebar"
      onClick={toggle}
    >
      {collapsed ? (
        <IconLayoutSidebarLeftExpand />
      ) : (
        <IconLayoutSidebarLeftCollapse />
      )}
    </Button>
  );
}

/** The old name, kept for the tests and screens that render the rail toggle. */
export const RailToggle = ShellToggle;
