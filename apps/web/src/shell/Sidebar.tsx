import { Link, useLocation } from 'react-router-dom';
import {
  profileDisplayName,
  type UsageView,
  type UserProfile,
} from '@cvgs/core';
import { Badge, cx, Icon, type IconName } from '../ui/index.js';
import { AccountMenu } from './AccountMenu.js';
import { PlanChip } from './PlanChip.js';
import { useSidebarCollapse } from './SidebarCollapse.js';

export interface SidebarProps {
  usage: UsageView | null;
  profile: UserProfile | null;
  /** Drawer open state on narrow viewports. */
  open: boolean;
  /** Called when a nav item is chosen (closes the mobile drawer). */
  onNavigate: () => void;
  /** Signed-in identity, for the account menu the profile row now opens. */
  email?: string;
  signOut?: () => Promise<void>;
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
  /**
   * Announced, but not yet built.
   *
   * The rule elsewhere in this file is that a nav entry leading nowhere is
   * worse than an absent one, and that still holds — for entries that look
   * live. This one does not: it is not a link, it cannot be clicked or focused,
   * and it says "Soon" in the row. A disabled, labelled placeholder sets an
   * expectation; a dead link breaks a promise.
   */
  soon?: boolean;
}

/** Creating a new document belongs to Tailor to Job, not to the library. */
const TAILOR_PATH = '/resumes/new';

/**
 * Picking an unfinished interview back up is the same flow, not the library —
 * the candidate is tailoring, they are simply doing it on a run that already
 * exists.
 */
const isTailoring = (p: string): boolean =>
  p === TAILOR_PATH || /^\/resumes\/[^/]+\/interview$/.test(p);

/** The candidate's career record — the source every document is made from. */
const GLOBAL_RESUME_PATH = '/global-resume';

/**
 * The name to address the user by. Re-exported from `@cvgs/core` so the sidebar,
 * the account menu, and the server agree on one answer: the name the user typed
 * (#21), else a derivation from the email local-part, else a neutral label.
 */
export const displayName = (email: string | undefined): string =>
  profileDisplayName({ email });

/** Primary navigation. Collapses to a drawer on narrow viewports. */
export function Sidebar({
  usage,
  profile,
  open,
  onNavigate,
  email,
  signOut,
}: SidebarProps) {
  const { pathname } = useLocation();
  /*
   * The ONLY thing the collapsed rail needs React for. Labels are withdrawn in
   * CSS — visually, so they stay in the accessibility tree — but the plan chip
   * is prose rather than a destination, and the requirement is that it be
   * ABSENT when collapsed rather than truncated or hidden. Absent is a render
   * decision, so it is made here.
   */
  const { collapsed } = useSidebarCollapse();

  /*
   * Only sections that exist. The reference also shows Templates and Job
   * Tracker; neither is built (Templates is #21, Job Tracker is unplanned), and
   * a nav entry that leads nowhere is worse than an absent one.
   */
  /*
   * The single-purpose sections: each one is a thing you make for ONE job.
   */
  const workspace: NavItem[] = [
    {
      to: '/resumes',
      label: 'Documents',
      icon: 'description',
      // The library and any saved document in it — but not the new-run flow.
      owns: (p) =>
        p === '/resumes' || (p.startsWith('/resumes/') && !isTailoring(p)),
    },
    {
      to: TAILOR_PATH,
      label: 'Tailor to Job',
      icon: 'auto_fix',
      owns: isTailoring,
    },
    {
      to: '/cover-letters',
      label: 'Cover letters',
      icon: 'mail',
      owns: (p) => p.startsWith('/cover-letters'),
    },
    {
      to: '/assessments',
      label: 'Assessments',
      icon: 'fact_check',
      owns: () => false,
      soon: true,
    },
  ];

  /*
   * Set apart, below the rule, on its own.
   *
   * Everything above is made for one job and discarded with it. This is the
   * candidate's whole career, kept — a different kind of thing, not a fourth
   * section of the same kind. Grouping it with them by position said they were
   * peers; separating it says what it is without a line of copy, which is the
   * only explanation a nav rail has room for.
   */
  const record: NavItem[] = [
    {
      to: GLOBAL_RESUME_PATH,
      label: 'Global resume',
      icon: 'auto_fix',
      owns: (p) => p.startsWith(GLOBAL_RESUME_PATH),
    },
  ];

  function row(item: NavItem) {
    const active = item.owns(pathname);
    /*
     * Rendered as text, not as a disabled link. There is nothing to navigate
     * to, so there is no link to disable — and a focusable control that does
     * nothing is a worse answer for a keyboard user than plain content. The
     * "Soon" pill is visible rather than a tooltip, so the reason it is inert
     * arrives with it instead of on hover.
     */
    if (item.soon) {
      return (
        <li key={item.to}>
          <span
            className="shell__nav-link shell__nav-link--soon"
            aria-label={item.label}
          >
            <Icon name={item.icon} size={20} />
            <span className="shell__nav-label">{item.label}</span>
            <Badge tone="neutral" className="shell__nav-soon">
              Soon
            </Badge>
          </span>
        </li>
      );
    }
    return (
      <li key={item.to}>
        <Link
          to={item.to}
          onClick={onNavigate}
          aria-current={active ? 'page' : undefined}
          /*
           * Belt and braces with the visually-hidden label beside it. The label
           * text alone already names the row, and this survives anyone later
           * reaching for `display: none` — which is how a rail of anonymous
           * glyphs gets shipped by accident.
           */
          aria-label={item.label}
          className={cx('shell__nav-link', active && 'shell__nav-link--active')}
        >
          <Icon name={item.icon} size={20} />
          <span className="shell__nav-label">{item.label}</span>
        </Link>
      </li>
    );
  }

  return (
    <nav
      id="shell-sidebar"
      className={cx('shell__sidebar', open && 'shell__sidebar--open')}
      aria-label="Primary"
    >
      <p className="shell__nav-group" id="nav-workspace">
        Workspace
      </p>
      <ul className="shell__nav" aria-labelledby="nav-workspace">
        {workspace.map(row)}
      </ul>

      {/*
        A real group, not a styled gap: the rule is decoration, and a screen
        reader needs the same distinction the sighted user is being given.
      */}
      <p className="shell__nav-group shell__nav-group--ruled" id="nav-record">
        Your career
      </p>
      <ul className="shell__nav" aria-labelledby="nav-record">
        {record.map(row)}
      </ul>

      {/* Pushes identity and the plan card to the foot of the rail. */}
      <div className="shell__nav-spacer" />

      {!collapsed && <PlanChip usage={usage} />}

      {/*
        Identity and the account menu are ONE control now that the top bar is
        gone. Before, the bar carried an avatar button and the sidebar carried a
        profile card showing the same person — two places saying the same thing,
        one of which was also a menu. The card is the menu.
      */}
      <div className="shell__profile">
        <AccountMenu email={email ?? profile?.email} signOut={signOut} />
        <span className="shell__profile-text">
          <strong>{profileDisplayName(profile)}</strong>
          <small>{profile?.email ?? 'Signed in'}</small>
        </span>
        {/*
          Settings sits ON the identity it belongs to, rather than as a nav row
          of its own at the foot of the list. It is not a section of the
          workspace — it is what you do to the account named beside it.
        */}
        <Link
          to="/preferences"
          onClick={onNavigate}
          className="shell__profile-settings"
          aria-label="Settings"
          title="Settings"
          aria-current={
            pathname.startsWith('/preferences') ? 'page' : undefined
          }
        >
          <Icon name="settings" size={16} />
        </Link>
      </div>
    </nav>
  );
}
