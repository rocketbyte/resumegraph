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

/* One destination's row, shared by the groups and Referral. */
const ROW =
  'h-auto gap-3 rounded-(--radius-lg) px-3 py-[7px] text-sm font-medium text-(--color-text-muted) hover:bg-(--color-hover-tint) hover:text-(--color-text) active:bg-(--color-selected) data-active:bg-(--color-selected) data-active:text-(--color-accent-ink) data-active:hover:bg-(--color-selected) data-active:[&_svg]:text-(--color-accent) group-data-[collapsible=icon]:size-auto! group-data-[collapsible=icon]:w-full! group-data-[collapsible=icon]:px-3! group-data-[collapsible=icon]:py-2! [&_svg]:size-5 data-active:[&_svg]:stroke-[2.25] [&_svg]:transition-transform [&_svg]:duration-(--dur-base) [&_svg]:ease-(--ease-spring) motion-safe:hover:[&_svg]:-translate-y-px motion-safe:hover:[&_svg]:-rotate-6 [&>[data-nav-label]]:text-clip';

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
 * A group's heading: sentence case and quiet, so it names the group without
 * competing with the rows. On the icon rail it keeps its height, invisible,
 * so the groups stay apart and the icons do not jump as the rail folds.
 */
const GROUP_LABEL =
  'mb-1 h-6 px-3 text-xs font-medium text-(--color-text-subtle) group-data-[collapsible=icon]:mt-0';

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
        <item.icon />
        <span data-nav-label="" className={RAIL_FADE}>
          {item.label}
        </span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    // The rail as the product has always drawn it: a surface card inset from
    // the page by the app frame, the brand at the top, the one action as a
    // pill, the destinations in three labelled groups, then Referral, and the
    // plan and the person as one card at the foot.
    <SidebarRoot
      variant="floating"
      collapsible="icon"
      id="shell-sidebar"
      className="p-(--app-frame)"
    >
      <nav
        aria-label={m.nav_primary()}
        className="flex h-full flex-col gap-1.5 overflow-hidden px-3.5 pt-[22px] pb-[18px]"
      >
        {/* The toggle sits with the brand, as the header's trailing control;
            collapsed, it stacks under the mark so the icon rail keeps it. */}
        <SidebarHeader className="flex-row items-center gap-1 p-0 pb-3 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:items-start group-data-[collapsible=icon]:gap-3">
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

        <SidebarContent className="gap-4 pt-1">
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
                <SidebarMenu aria-labelledby={headingId} className="gap-0.5">
                  {group.items.map(row)}
                </SidebarMenu>
              </SidebarGroup>
            );
          })}
        </SidebarContent>

        {/* Referral (#159): apart from the work, just above the plan and the
            person it belongs with. */}
        <SidebarMenu className="mt-auto pb-1.5">{row(referral())}</SidebarMenu>

        <SidebarFooter className="-mx-1 gap-0.5 rounded-(--radius-xl) border bg-(--color-surface-2) p-1 transition-colors duration-(--dur-base) ease-(--ease-out) group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:bg-transparent">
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
