import { Link, useLocation } from 'react-router-dom';
import type { UsageView, UserProfile } from '@cvgs/core';
import { Avatar, cx, Icon, type IconName } from '../ui/index.js';
import { PlanChip } from './PlanChip.js';

export interface SidebarCounts {
  resumes?: number;
  coverLetters?: number;
}

export interface SidebarProps {
  usage: UsageView | null;
  profile: UserProfile | null;
  /** Real item counts shown on the nav rows; a row omits its count when absent. */
  counts?: SidebarCounts;
  /** Drawer open state on narrow viewports. */
  open: boolean;
  /** Called when a nav item is chosen (closes the mobile drawer). */
  onNavigate: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  /**
   * Whether this row owns the given path. Explicit rather than relying on
   * `NavLink`'s prefix matching: `/resumes` is a prefix of `/resumes/new`, so
   * prefix matching lit up Documents and Tailor to Job at the same time.
   * Sections are mutually exclusive — exactly one row is ever current.
   */
  owns: (pathname: string) => boolean;
  count?: number;
}

/** Creating a new document belongs to Tailor to Job, not to the library. */
const TAILOR_PATH = '/resumes/new';

/**
 * A display name derived from the email local-part — the profile carries no
 * name field, so this is a derivation, not a claim about the person. Falls back
 * to a neutral label when there is no email at all.
 */
export function displayName(email: string | undefined): string {
  const local = email?.split('@')[0]?.trim();
  if (!local) return 'Your account';
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/** Primary navigation. Collapses to a drawer on narrow viewports. */
export function Sidebar({
  usage,
  profile,
  counts,
  open,
  onNavigate,
}: SidebarProps) {
  const { pathname } = useLocation();

  /*
   * Only sections that exist. The reference also shows Templates and Job
   * Tracker; neither is built (Templates is #21, Job Tracker is unplanned), and
   * a nav entry that leads nowhere is worse than an absent one.
   */
  const workspace: NavItem[] = [
    {
      to: '/resumes',
      label: 'Documents',
      icon: 'description',
      // The library and any saved document in it — but not the new-run flow.
      owns: (p) =>
        p === '/resumes' || (p.startsWith('/resumes/') && p !== TAILOR_PATH),
      count: counts?.resumes,
    },
    {
      to: TAILOR_PATH,
      label: 'Tailor to Job',
      icon: 'auto_fix',
      owns: (p) => p === TAILOR_PATH,
    },
    {
      to: '/cover-letters',
      label: 'Cover letters',
      icon: 'mail',
      owns: (p) => p.startsWith('/cover-letters'),
      count: counts?.coverLetters,
    },
  ];

  const foot: NavItem[] = [
    {
      to: '/preferences',
      label: 'Settings',
      icon: 'settings',
      owns: (p) => p.startsWith('/preferences'),
    },
  ];

  function row(item: NavItem) {
    const active = item.owns(pathname);
    return (
      <li key={item.to}>
        <Link
          to={item.to}
          onClick={onNavigate}
          aria-current={active ? 'page' : undefined}
          /*
           * Without this the label and the count run together into
           * "Documents2" for a screen reader, because they are adjacent inline
           * elements with no whitespace between them. The visible label is
           * still contained in the accessible name (WCAG 2.5.3).
           */
          aria-label={
            item.count != null ? `${item.label}, ${item.count}` : undefined
          }
          className={cx('shell__nav-link', active && 'shell__nav-link--active')}
        >
          <Icon name={item.icon} size={20} />
          <span className="shell__nav-label">{item.label}</span>
          {item.count != null && (
            <span className="shell__nav-count" aria-hidden="true">
              {item.count}
            </span>
          )}
        </Link>
      </li>
    );
  }

  return (
    <nav
      className={cx('shell__sidebar', open && 'shell__sidebar--open')}
      aria-label="Primary"
    >
      <div className="shell__profile">
        <Avatar size="2.5rem" name={displayName(profile?.email)} />
        <span className="shell__profile-text">
          <strong>{displayName(profile?.email)}</strong>
          <small>{profile?.email ?? 'Signed in'}</small>
        </span>
      </div>

      <p className="shell__nav-group" id="nav-workspace">
        Workspace
      </p>
      <ul className="shell__nav" aria-labelledby="nav-workspace">
        {workspace.map(row)}
      </ul>

      <PlanChip usage={usage} />

      <ul className="shell__nav shell__nav--foot">{foot.map(row)}</ul>
    </nav>
  );
}
