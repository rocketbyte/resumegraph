import { useId } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  IconBriefcase,
  IconCalendar,
  IconChecklist,
  IconFileText,
  IconGift,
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

/*
 * Three groups, one scheme: by what you are doing (#147). What you make
 * (Workspace) first, where the app opens; then the search you send it out for
 * (Job search); then what all of that is drawn from (Your career): the
 * profile, and the tests of its skills.
 */
function groups(
  attention = 0,
): { id: string; label: string; items: NavItem[] }[] {
  return [
    {
      id: 'workspace',
      label: m.nav_group_workspace(),
      items: [
        {
          to: '/resumes',
          label: m.nav_documents(),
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
          icon: IconBriefcase,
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

  return (
    // The rail as the product has always drawn it: a surface card inset from
    // the page by the app frame, the brand at the top, the one action as a
    // pill, the destinations in three labelled groups, the plan and the person
    // as one card at the foot.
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

        <SidebarContent className="gap-0">
          {groups(attention).map((group, index) => {
            const headingId = `${idBase}-${group.id}`;
            return (
              <div key={group.id}>
                {/* The labels set the groups apart; no rule between them. */}
                <SidebarGroup
                  className={cn('px-0 pb-0', index > 0 ? 'pt-4' : 'pt-2')}
                >
                  <SidebarGroupLabel
                    id={headingId}
                    className={cn(
                      'mb-1 h-auto px-3 text-[11px] font-medium tracking-[0.06em] text-(--color-text-subtle) uppercase group-data-[collapsible=icon]:mt-0',
                      RAIL_FADE,
                    )}
                  >
                    {group.label}
                  </SidebarGroupLabel>
                  <SidebarMenu aria-labelledby={headingId} className="gap-0.5">
                    {group.items.map((item) => (
                      <SidebarMenuItem key={item.to}>
                        <SidebarMenuButton
                          tooltip={item.label}
                          isActive={item.owns(pathname)}
                          className={ROW}
                          render={
                            <Link
                              to={item.to}
                              onClick={(event) => {
                                // A mouse click (`detail` above zero) leaves no
                                // focus ring on the row it just selected.
                                if (event.detail > 0) {
                                  event.currentTarget.blur();
                                }
                                navigate();
                              }}
                              aria-label={
                                item.count
                                  ? m.nav_with_count({
                                      label: item.label,
                                      count: item.count,
                                    })
                                  : item.label
                              }
                              aria-current={
                                item.owns(pathname) ? 'page' : undefined
                              }
                            />
                          }
                        >
                          <item.icon />
                          <span data-nav-label="" className={RAIL_FADE}>
                            {item.label}
                          </span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroup>
              </div>
            );
          })}
        </SidebarContent>

        {/* Referral (#159): apart from the work, just above the plan and the
            person it belongs with. */}
        <SidebarMenu className="mt-auto pb-1.5">
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={m.nav_referral()}
              isActive={pathname.startsWith(REFERRAL_PATH)}
              className={ROW}
              render={
                <Link
                  to={REFERRAL_PATH}
                  onClick={(event) => {
                    if (event.detail > 0) event.currentTarget.blur();
                    navigate();
                  }}
                  aria-current={
                    pathname.startsWith(REFERRAL_PATH) ? 'page' : undefined
                  }
                />
              }
            >
              <IconGift />
              <span data-nav-label="" className={RAIL_FADE}>
                {m.nav_referral()}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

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
