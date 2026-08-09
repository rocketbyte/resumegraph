import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../ui/index.js';
import { AccountMenu } from './AccountMenu.js';
import { useSidebarCollapse } from './SidebarCollapse.js';

export interface TopBarProps {
  email?: string;
  signOut?: () => Promise<void>;
  onToggleNav: () => void;
  /**
   * Receives the node a screen's own actions are portalled into — see
   * `TopBarActions`. The bar owns where they sit; the screen owns what they are.
   */
  actionSlotRef?: (node: HTMLDivElement | null) => void;
}

/**
 * Routes that put the user inside a single document, where the bar collapses to
 * a way back out. Everywhere else it carries the library-level controls.
 */
function isFocusedRoute(pathname: string): boolean {
  return /^\/resumes\/[^/]+/.test(pathname);
}

/**
 * Top bar. Two variants, following the reference: inside the tailoring flow it
 * reduces to "Back to documents" plus the account cluster; on the library
 * screens it carries search and the primary create action.
 */
export function TopBar({
  email,
  signOut,
  onToggleNav,
  actionSlotRef,
}: TopBarProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [query, setQuery] = useState('');
  const focused = isFocusedRoute(pathname);
  const { collapsed, toggle } = useSidebarCollapse();

  return (
    <header className="shell__topbar">
      <div className="shell__topbar-left">
        <button
          type="button"
          className="ui-btn ui-btn--ghost ui-btn--sm shell__nav-toggle"
          aria-label="Toggle navigation"
          onClick={onToggleNav}
        >
          <Icon name="menu" />
        </button>

        {/*
          The wide-viewport rail toggle, beside the narrow-viewport drawer
          toggle rather than replacing it: they are two different controls for
          two different sidebars, and exactly one of them is ever on screen.

          It lives here, on a bar present on every authenticated screen, so a
          collapsed sidebar is never a trap — the way back is always in reach
          even for someone who does not know the shortcut.
        */}
        <button
          type="button"
          className="ui-btn ui-btn--ghost ui-btn--sm shell__rail-toggle"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          aria-controls="shell-sidebar"
          title="Toggle sidebar (⌘B)"
          onClick={toggle}
        >
          <Icon name="left_panel" />
        </button>

        {focused ? (
          <Link to="/resumes" className="shell__back">
            <Icon name="arrow_back" size={16} />
            Back to documents
          </Link>
        ) : (
          /*
           * Search filters the document library by role. It routes to /resumes
           * with a `q` param rather than calling a search endpoint — there is no
           * server search API, and this change does not own adding one.
           */
          <form
            className="shell__search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const q = query.trim();
              navigate(q ? `/resumes?q=${encodeURIComponent(q)}` : '/resumes');
            }}
          >
            <Icon name="search" size={18} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your resumes…"
              aria-label="Search your resumes"
            />
          </form>
        )}
      </div>

      <div className="shell__topbar-right">
        {/* The current screen's own actions — save and export in the editor —
            before the account cluster, which is the shell's and not the
            screen's. Empty on every screen that has none. */}
        <div className="shell__topbar-actions" ref={actionSlotRef} />

        {!focused && (
          <Link
            to="/resumes/new"
            className="ui-btn ui-btn--primary ui-btn--sm shell__create"
          >
            <Icon name="add" size={18} />
            Create new
          </Link>
        )}
        {/*
          The reference also shows a notifications bell. There is no
          notifications feature behind it, and a control that does nothing is
          worse than an absent one — so it is omitted rather than stubbed.
        */}
        <AccountMenu email={email} signOut={signOut} />
      </div>
    </header>
  );
}
