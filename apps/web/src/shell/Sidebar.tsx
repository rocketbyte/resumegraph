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
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';
import { AccountMenu } from './AccountMenu.js';
import { PlanChip } from './PlanChip.js';
import { ShellToggle } from './ShellControls.js';
import { useSidebarCollapse } from './SidebarCollapse.js';
import { m } from '../i18n/index.js';
import { useAttentionCount } from '../features/reminders/upNext.js';
import { BrandMark } from '@/components/BrandMark';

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
  /** Announced but not built: rendered inert, with its own reason. */
  soon?: boolean;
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
 * Reading down, the rail says: do the work (Tailor), for the search you are
 * running (Job search), with these documents (Workspace), drawn from your
 * career. Only sections that exist are rows; Assessments is announced, inert.
 */
function groups(
  attention = 0,
): { id: string; label: string; items: NavItem[] }[] {
  return [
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
        {
          to: '/assessments',
          label: m.nav_assessments(),
          icon: IconChecklist,
          owns: () => false,
          soon: true,
        },
      ],
    },
    {
      id: 'record',
      label: m.nav_group_career(),
      items: [
        {
          to: GLOBAL_RESUME_PATH,
          label: m.nav_career_profile(),
          icon: IconUser,
          owns: (p) => p.startsWith(GLOBAL_RESUME_PATH),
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
  const tailoring = isTailoring(pathname);

  return (
    // The rail as the product has always drawn it: a surface card inset from
    // the page by the app frame, the brand at the top, the one action as a
    // pill, the destinations in two labelled groups, the plan and the person
    // as one card at the foot.
    <SidebarRoot
      variant="floating"
      collapsible="icon"
      id="shell-sidebar"
      className="p-(--app-frame)"
    >
      <nav
        aria-label={m.nav_primary()}
        className="flex h-full flex-col gap-1.5 px-[18px] pt-[22px] pb-[18px] group-data-[collapsible=icon]:px-2"
      >
        <SidebarHeader className="gap-0 p-0">
          <div className="flex items-center gap-[11px] px-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
            <span className="flex size-[38px] shrink-0 items-center justify-center">
              <BrandMark />
            </span>
            <span className="font-heading text-[length:var(--text-lg)] leading-(--leading-snug) font-semibold tracking-[-0.015em] whitespace-nowrap text-(--color-text) group-data-[collapsible=icon]:hidden">
              Resume Graph
            </span>
          </div>
          {/* The one action the product exists for, weighted as an action. */}
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                tooltip={m.nav_tailor()}
                isActive={tailoring}
                className="mt-5 mb-2 h-9 w-full justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground ring-(--color-focus-ring) ring-offset-2 transition-colors hover:bg-(--color-accent-hover) hover:text-primary-foreground data-active:bg-(--color-accent-hover) data-active:text-primary-foreground group-data-[collapsible=icon]:mt-5 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! [&_svg]:size-5"
                render={
                  <Link
                    to={TAILOR_PATH}
                    onClick={navigate}
                    aria-label={m.nav_tailor_label()}
                    aria-current={tailoring ? 'page' : undefined}
                  />
                }
              >
                <IconWand />
                <span
                  data-nav-label=""
                  className="group-data-[collapsible=icon]:hidden"
                >
                  {m.nav_tailor()}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <SidebarSeparator className="mx-3 mt-2 data-horizontal:w-auto" />
        </SidebarHeader>

        <SidebarContent className="gap-0">
          {groups(attention).map((group, index) => {
            const headingId = `${idBase}-${group.id}`;
            return (
              <div key={group.id}>
                {index > 0 && (
                  <SidebarSeparator className="mx-3 mt-5 data-horizontal:w-auto" />
                )}
                <SidebarGroup className="px-0 pt-4 pb-0">
                  <SidebarGroupLabel
                    id={headingId}
                    className="mb-2 h-auto px-3 text-[11px] font-medium tracking-[0.06em] text-(--color-text-subtle) uppercase"
                  >
                    {group.label}
                  </SidebarGroupLabel>
                  <SidebarMenu aria-labelledby={headingId} className="gap-0.5">
                    {group.items.map((item) => (
                      <SidebarMenuItem key={item.to}>
                        {item.soon ? (
                          /* Text, not a disabled link: nothing to navigate to,
                             so nothing focusable that does nothing. */
                          <span
                            data-nav-row=""
                            aria-label={item.label}
                            className="flex items-center gap-3 rounded-(--radius-lg) px-3 py-2 text-sm font-medium text-(--color-text-subtle) group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0 [&_svg]:size-5 [&_svg]:shrink-0"
                          >
                            <item.icon />
                            <span
                              data-nav-label=""
                              className="truncate group-data-[collapsible=icon]:hidden"
                            >
                              {item.label}
                            </span>
                            <span className="ml-auto text-xs text-(--color-text-subtle) group-data-[collapsible=icon]:hidden">
                              {m.nav_soon()}
                            </span>
                          </span>
                        ) : (
                          <SidebarMenuButton
                            tooltip={item.label}
                            isActive={item.owns(pathname)}
                            className="h-auto gap-3 rounded-(--radius-lg) px-3 py-2 text-sm font-medium text-(--color-text-muted) ring-(--color-border-strong) hover:bg-(--color-hover-tint) hover:text-(--color-text) active:bg-(--color-selected) data-active:bg-(--color-selected) data-active:text-(--color-accent-ink) data-active:hover:bg-(--color-selected) data-active:[&_svg]:text-(--color-accent) group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! [&_svg]:size-5 data-active:[&_svg]:stroke-[2.25]"
                            render={
                              <Link
                                to={item.to}
                                onClick={navigate}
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
                            <span
                              data-nav-label=""
                              className="group-data-[collapsible=icon]:hidden"
                            >
                              {item.label}
                            </span>
                          </SidebarMenuButton>
                        )}
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroup>
              </div>
            );
          })}
        </SidebarContent>

        <SidebarFooter className="mt-auto gap-0.5 rounded-(--radius-xl) border bg-(--color-surface-2) p-1.5 group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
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
      {/* The handle floats beside the rail, level with the brand. */}
      <ShellToggle className="absolute top-8 right-[calc(var(--app-frame)-2.5rem)] z-10 hidden size-8 rounded-full border bg-card text-(--color-text-subtle) hover:border-primary hover:bg-card hover:text-primary md:inline-flex" />
      {/* A mouse affordance on the edge; the keyboard has the toggle and ⌘B. */}
      <SidebarRail
        aria-hidden="true"
        title={
          collapsed ? m.shell_expand_sidebar() : m.shell_collapse_sidebar()
        }
      />
    </SidebarRoot>
  );
}
