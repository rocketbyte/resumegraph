import { NavLink } from 'react-router-dom';
import type { UsageView } from '@cvgs/core';
import { cx } from '../ui/index.js';
import { PlanChip } from './PlanChip.js';

export interface SidebarProps {
  usage: UsageView | null;
  /** Drawer open state on narrow viewports. */
  open: boolean;
  /** Called when a nav item is chosen (closes the mobile drawer). */
  onNavigate: () => void;
}

const NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/resumes', label: 'Resumes', end: false },
  { to: '/cover-letters', label: 'Cover letters', end: false },
  { to: '/preferences', label: 'Preferences', end: false },
];

/** Primary navigation. Collapses to a drawer on narrow viewports. */
export function Sidebar({ usage, open, onNavigate }: SidebarProps) {
  return (
    <nav
      className={cx('shell__sidebar', open && 'shell__sidebar--open')}
      aria-label="Primary"
    >
      <ul className="shell__nav">
        {NAV.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cx('shell__nav-link', isActive && 'shell__nav-link--active')
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
      <PlanChip usage={usage} />
    </nav>
  );
}
