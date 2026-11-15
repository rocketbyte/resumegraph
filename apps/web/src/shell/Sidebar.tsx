import { useId } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  IconBriefcase,
  IconCalendar,
  IconChecklist,
  IconFileText,
  IconMail,
  IconUser,
  IconWand,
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
import { DocumentMark } from '@/components/DocumentMark';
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

export const displayName = (email: string | undefined): string =>
  profileDisplayName({ email });

/*
 * Two groups (#159). The places a job search is run from, first and without a
 * heading — what you make, what you have applied to, and when — then what all
 * of it is drawn from, under one quiet label: the profile, the tests of its
 * skills, and the letters written from it.
 */
function groups(
  attention = 0,
): { id: string; label?: string; items: NavItem[] }[] {
  return [
    {
      id: 'main',
      items: [
        {
          to: '/resumes',
          label: m.nav_documents(),
          icon: IconFileText,
          owns: (p) =>
            p === '/resumes' || (p.startsWith('/resumes/') && !isTailoring(p)),
        },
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
        {
          to: '/cover-letters',
          label: m.nav_cover_letters(),
          icon: IconMail,
          owns: (p) => p.startsWith('/cover-letters'),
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
    // The rail in the wizard's design line (#159): flat on the page's ground
    // behind a hairline edge rather than a card of its own, the brand as the
    // wizard draws it, the destinations in three groups set apart by space,
    // and the plan and the person as one card at the foot.
    <SidebarRoot
      variant="floating"
      collapsible="icon"
      id="shell-sidebar"
      className="border-r border-(--color-border) p-(--app-frame) [&>[data-slot=sidebar-inner]]:ring-0"
    >
      <nav
        aria-label={m.nav_primary()}
        className="flex h-full flex-col gap-1.5 overflow-hidden px-2.5 pt-[15px] pb-3"
      >
        {/* The toggle sits with the brand, as the header's trailing control;
            collapsed, it stacks under the mark so the icon rail keeps it. */}
        <SidebarHeader className="flex-row items-center gap-1 p-0 pb-4 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:items-start group-data-[collapsible=icon]:gap-3">
          <div className="flex min-w-0 items-center gap-[11px] px-[5px]">
            <DocumentMark />
            <span
              className={cn(
                'font-heading text-[length:var(--text-lg)] leading-(--leading-snug) font-semibold tracking-[-0.015em] text-(--color-text)',
                RAIL_FADE,
              )}
            >
              Resume Graph
            </span>
          </div>
          <ShellToggle className="ml-auto hidden text-(--color-text-subtle) aria-expanded:bg-transparent aria-expanded:text-(--color-text-subtle) hover:bg-(--color-hover-tint) aria-expanded:hover:bg-(--color-hover-tint) aria-expanded:hover:text-(--color-text) hover:text-(--color-text) md:inline-flex group-data-[collapsible=icon]:ml-[7px]" />
        </SidebarHeader>

        {/*
         * The one action the product exists for, heading the rail as the
         * wizard's one button heads a step: always in the same place, on every
         * screen and in the phone's drawer. Collapsed, it keeps its icon.
         */}
        <Link
          to={TAILOR_PATH}
          onClick={navigate}
          aria-label={m.nav_tailor_label()}
          title={m.nav_tailor_label()}
          className="flex h-10 shrink-0 items-center justify-center gap-2 overflow-hidden rounded-(--radius-lg) bg-primary px-3 text-sm font-semibold whitespace-nowrap text-primary-foreground no-underline shadow-[0_1px_2px_rgb(15_23_42/0.12)] transition-[filter] duration-(--dur-fast) ease-(--ease-out) hover:text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring) group-data-[collapsible=icon]:px-0 [&_svg]:size-[18px] [&_svg]:shrink-0"
        >
          <IconWand aria-hidden="true" />
          <span
            className={cn(RAIL_FADE, 'group-data-[collapsible=icon]:hidden')}
          >
            {m.nav_tailor()}
          </span>
        </Link>

        <SidebarContent className="gap-0">
          {groups(attention).map((group, index) => {
            const headingId = `${idBase}-${group.id}`;
            return (
              <div key={group.id}>
                {/* Groups are set apart by space alone: a label and a rule
                    both said the same thing. */}
                <SidebarGroup
                  className={cn(
                    'px-0 pb-0',
                    index > 0
                      ? 'pt-6 group-data-[collapsible=icon]:pt-3'
                      : 'pt-4',
                  )}
                >
                  {group.label && (
                    <SidebarGroupLabel
                      id={headingId}
                      className={cn(
                        'mb-1 h-auto px-3 text-xs font-medium text-(--color-text-subtle) group-data-[collapsible=icon]:mt-0',
                        RAIL_FADE,
                      )}
                    >
                      {group.label}
                    </SidebarGroupLabel>
                  )}
                  <SidebarMenu
                    aria-labelledby={group.label ? headingId : undefined}
                    className="gap-0.5"
                  >
                    {group.items.map((item) => (
                      <SidebarMenuItem key={item.to}>
                        <SidebarMenuButton
                          tooltip={item.label}
                          isActive={item.owns(pathname)}
                          className="h-auto gap-3 rounded-(--radius-lg) px-3 py-2 text-sm font-medium text-(--color-text-muted) hover:bg-(--color-hover-tint) hover:text-(--color-text) active:bg-(--color-hover-tint) data-active:bg-card data-active:font-semibold data-active:text-(--color-text) data-active:shadow-[0_0_0_1px_var(--color-border),0_1px_2px_rgb(15_23_42/0.05)] data-active:hover:bg-card data-active:[&_svg]:text-(--color-accent) group-data-[collapsible=icon]:size-auto! group-data-[collapsible=icon]:w-full! group-data-[collapsible=icon]:px-3! group-data-[collapsible=icon]:py-2! [&_svg]:size-5 data-active:[&_svg]:stroke-[2.25] [&_svg]:transition-transform [&_svg]:duration-(--dur-base) [&_svg]:ease-(--ease-spring) motion-safe:hover:[&_svg]:-translate-y-px motion-safe:hover:[&_svg]:-rotate-6 [&>[data-nav-label]]:text-clip"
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

        {/* One card, like the wizard's: the plan above the person. */}
        <SidebarFooter className="mt-auto gap-0 divide-y overflow-hidden rounded-xl border bg-card p-0 transition-colors duration-(--dur-base) ease-(--ease-out) group-data-[collapsible=icon]:divide-transparent group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:bg-transparent">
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
