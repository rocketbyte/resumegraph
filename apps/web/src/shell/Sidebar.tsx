import { useId } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  IconCalendar,
  IconChecklist,
  IconFileText,
  IconGift,
  IconLayoutKanban,
  IconMail,
  IconUser,
  type Icon as TablerIcon,
} from '@tabler/icons-react';
import {
  profileDisplayName,
  type UsageView,
  type UserProfile,
} from '@resumegraph/core';
import {
  Sidebar as SidebarRoot,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { AccountMenu } from './AccountMenu.js';
import { PlanChip } from './PlanChip.js';
import { ShellToggle } from './ShellControls.js';
import { useSidebarCollapse } from './SidebarCollapse.js';
import { m } from '../i18n/index.js';
import { useAttentionCount } from '../features/reminders/upNext.js';
import { BrandMark } from '@/components/BrandMark';
import { cn } from '@/lib/utils';
import { RAIL_FADE } from './shellStyles.js';

export interface SidebarProps {
  usage: UsageView | null;
  profile: UserProfile | null;
  /** Kept for callers; the drawer on narrow viewports is the sidebar's own sheet. */
  open?: boolean;
  /** Called when a nav item is chosen. */
  onNavigate: () => void;
  email?: string;
  signOut?: () => Promise<void>;
}

interface NavItem {
  to: string;
  label: string;
  icon: TablerIcon;
  /**
   * Whether this row owns the path. Explicit rather than prefix matching:
   * `/resumes` is a prefix of `/resumes/new`, which belongs to Tailor.
   * Exactly one row is ever current.
   */
  owns: (pathname: string) => boolean;
  /** Things needing attention, shown when above zero and named for readers (#127). */
  count?: number;
}

/** Creating a new document belongs to Tailor to Job, not to the library. */
const TAILOR_PATH = '/resumes/new';

const isTailoring = (p: string): boolean =>
  p === TAILOR_PATH || /^\/resumes\/[^/]+\/interview$/.test(p);

const GLOBAL_RESUME_PATH = '/global-resume';
const REFERRAL_PATH = '/referral';

/*
 * One destination's row, shared by the groups and Referral: a 34px target,
 * 6px corners (the panel's 16px less the rail's inset, so the two curves
 * nest), and three steps of text: rows in the body ink at regular weight, the
 * current one in the accent ink at medium, group headings in the subtle grey.
 * The icon takes its row's colour, so the two read as one. Where you are is
 * marked by its own fill (`--nav-active`, the brand's light tint), a
 * brand-blue icon and a short brand-blue bar at the leading edge.
 * Hover is a plain wash and colour is the only motion. On the icon rail the
 * padding does not change, so the icons stay put as the rail folds.
 */
const ROW =
  'relative h-[34px] gap-2.5 rounded-(--radius-sm) px-3 text-[0.8125rem] font-normal tracking-[-0.01em] text-(--color-text) transition-colors duration-(--dur-fast) ease-(--ease-out) hover:bg-(--color-surface-2) active:bg-(--color-surface-3) data-active:bg-(image:--nav-active) data-active:font-medium data-active:text-(--color-accent-ink) data-active:hover:bg-(image:--nav-active) focus-visible:ring-2 focus-visible:ring-(--color-focus-ring) before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-(--color-brand) before:opacity-0 before:transition-opacity before:duration-(--dur-fast) data-active:before:opacity-100 group-data-[collapsible=icon]:size-auto! group-data-[collapsible=icon]:h-[34px]! group-data-[collapsible=icon]:w-full! group-data-[collapsible=icon]:px-3! group-data-[collapsible=icon]:py-0! [&_svg]:size-[18px] [&_svg]:stroke-[1.75] [&_svg]:text-current data-active:[&_svg]:stroke-2 data-active:[&_svg]:text-(--nav-icon-active) [&>[data-nav-label]]:flex-1 [&>[data-nav-label]]:text-clip';

/*
 * A row's count (#127), drawn for the eye; the link's name already says it.
 * A pill at the row's end when the rail is open, a dot on the icon when it
 * is folded. Both in the brand's colour.
 */
const COUNT =
  'ms-auto min-w-5 rounded-(--radius-full) bg-(--color-brand) px-1.5 text-center text-[0.6875rem]/5 font-semibold text-(--color-on-brand) tabular-nums';
const COUNT_DOT =
  'pointer-events-none absolute top-1.5 left-[26px] size-2 rounded-full bg-(--color-brand) ring-2 ring-(--color-surface) opacity-0 transition-opacity duration-150 group-data-[collapsible=icon]:opacity-100';

export const displayName = (email: string | undefined): string =>
  profileDisplayName({ email });

interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

/*
 * Three labelled groups (#159), Documents first, where the app opens: what
 * you make (resumes and cover letters), the search you send it out for
 * (applications and the calendar), then what all of it is drawn from (the
 * profile, and the tests of its skills). Every row is a link and every group
 * is always open: six destinations need no disclosure, and a heading that
 * only toggles would read as a page that does not open.
 */
function groups(attention = 0): NavGroup[] {
  return [
    {
      id: 'documents',
      label: m.nav_documents(),
      items: [
        {
          to: '/resumes',
          label: m.nav_resumes(),
          icon: IconFileText,
          owns: (p) =>
            p === '/resumes' || (p.startsWith('/resumes/') && !isTailoring(p)),
        },
        {
          to: '/cover-letters',
          label: m.nav_cover_letters(),
          icon: IconMail,
          owns: (p) => p.startsWith('/cover-letters'),
        },
      ],
    },
    {
      id: 'job-search',
      label: m.nav_group_job_search(),
      items: [
        {
          to: '/applications',
          label: m.nav_applications(),
          icon: IconLayoutKanban,
          owns: (p) => p === '/applications' || p.startsWith('/applications/'),
          count: attention,
        },
        {
          to: '/calendar',
          label: m.nav_calendar(),
          icon: IconCalendar,
          owns: (p) => p === '/calendar',
        },
      ],
    },
    {
      id: 'career',
      label: m.nav_group_career(),
      items: [
        {
          to: GLOBAL_RESUME_PATH,
          label: m.nav_career_profile(),
          icon: IconUser,
          owns: (p) => p.startsWith(GLOBAL_RESUME_PATH),
        },
        {
          to: '/assessments',
          label: m.nav_assessments(),
          icon: IconChecklist,
          owns: (p) => p.startsWith('/assessments'),
        },
      ],
    },
  ];
}

const referral = (): NavItem => ({
  to: REFERRAL_PATH,
  label: m.nav_referral(),
  icon: IconGift,
  owns: (p) => p.startsWith(REFERRAL_PATH),
});

/*
 * A group's heading: small spaced capitals in the subtle grey, a label for
 * the rows below rather than one more line to read. On the icon rail it keeps its height, invisible,
 * so the groups stay apart and the icons do not jump as the rail folds.
 */
const GROUP_LABEL =
  'mb-1 h-5 px-3 text-[0.6875rem] font-semibold tracking-[0.06em] text-(--color-text-subtle) uppercase group-data-[collapsible=icon]:mt-0';

/** Primary navigation: an icon rail when collapsed, a sheet on a phone. */
export function Sidebar({
  usage,
  profile,
  onNavigate,
  email,
  signOut,
}: SidebarProps) {
  const { pathname } = useLocation();
  const { collapsed } = useSidebarCollapse();
  const attention = useAttentionCount();
  const { setOpenMobile } = useSidebar();
  const idBase = useId();
  const navigate = () => {
    setOpenMobile(false);
    onNavigate();
  };
  /* One destination's row, in a group or as Referral. */
  const row = (item: NavItem) => (
    <SidebarMenuItem key={item.to}>
      <SidebarMenuButton
        tooltip={item.label}
        isActive={item.owns(pathname)}
        className={ROW}
        render={
          <Link
            to={item.to}
            onClick={(event) => {
              // A mouse click (`detail` above zero) leaves no focus ring on
              // the row it just selected.
              if (event.detail > 0) event.currentTarget.blur();
              navigate();
            }}
            aria-label={
              item.count
                ? m.nav_with_count({ label: item.label, count: item.count })
                : item.label
            }
            aria-current={item.owns(pathname) ? 'page' : undefined}
          />
        }
      >
        <item.icon aria-hidden="true" />
        <span data-nav-label="" className={RAIL_FADE}>
          {item.label}
        </span>
        {item.count ? (
          <>
            <span className={cn(COUNT, RAIL_FADE)} aria-hidden="true">
              {item.count > 99 ? '99+' : item.count}
            </span>
            <span className={COUNT_DOT} aria-hidden="true" />
          </>
        ) : null}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    // The rail as the product has always drawn it: a surface card inset from
    // the page by the app frame, the brand at the top, the one action as a
    // pill, the destinations in three labelled groups, then Referral, and the
    // plan and the person under a hairline at the foot.
    <SidebarRoot
      variant="floating"
      collapsible="icon"
      id="shell-sidebar"
      className="p-(--app-frame)"
    >
      <nav
        aria-label={m.nav_primary()}
        className="flex h-full flex-col gap-1.5 overflow-hidden bg-(--color-surface) px-3.5 pt-[22px] pb-[18px] md:rounded-(--radius-2xl)"
      >
        {/* The toggle sits with the brand, as the header's trailing control;
            collapsed, it stacks under the mark so the icon rail keeps it. */}
        <SidebarHeader className="flex-row items-center gap-1 p-0 pb-6 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:items-start group-data-[collapsible=icon]:gap-3">
          <div className="flex min-w-0 items-center gap-[11px] px-[3px]">
            <span className="flex size-[38px] shrink-0 items-center justify-center">
              <BrandMark />
            </span>
            <span
              className={cn(
                'font-heading text-[length:var(--text-lg)] leading-(--leading-snug) font-semibold tracking-[-0.015em] text-(--color-text)',
                RAIL_FADE,
              )}
            >
              Resume Graph
            </span>
          </div>
          <ShellToggle className="ml-auto hidden text-(--color-text-subtle) hover:text-(--color-text) md:inline-flex group-data-[collapsible=icon]:ml-[6px]" />
        </SidebarHeader>

        <SidebarContent className="gap-5 pt-1">
          {groups(attention).map((group) => {
            const headingId = `${idBase}-${group.id}`;
            return (
              <SidebarGroup key={group.id} className="p-0">
                <SidebarGroupLabel
                  id={headingId}
                  className={cn(GROUP_LABEL, RAIL_FADE)}
                >
                  {group.label}
                </SidebarGroupLabel>
                <SidebarMenu aria-labelledby={headingId} className="gap-1">
                  {group.items.map(row)}
                </SidebarMenu>
              </SidebarGroup>
            );
          })}
        </SidebarContent>

        {/* Referral (#159): apart from the work, just above the plan and the
            person it belongs with. */}
        <SidebarMenu className="mt-auto pb-2">{row(referral())}</SidebarMenu>

        <SidebarFooter className="gap-1 border-t border-(--color-border) p-0 pt-3">
          <PlanChip usage={usage} collapsed={collapsed} />
          <AccountMenu
            name={profileDisplayName(profile, m.account_fallback_name())}
            email={email ?? profile?.email}
            signOut={signOut}
            onNavigate={navigate}
            collapsed={collapsed}
          />
        </SidebarFooter>
      </nav>
    </SidebarRoot>
  );
}
