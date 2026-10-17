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
} from '@cvgs/core';
import { Badge } from '@/components/ui/badge';
import {
  Sidebar as SidebarRoot,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';
import { BrandMark } from '../ui/BrandMark.js';
import { AccountMenu } from './AccountMenu.js';
import { PlanChip } from './PlanChip.js';
import { useSidebarCollapse } from './SidebarCollapse.js';
import { m } from '../i18n/index.js';
import { useAttentionCount } from '../features/reminders/upNext.js';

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
    <SidebarRoot collapsible="icon" id="shell-sidebar">
      <nav aria-label={m.nav_primary()} className="flex h-full flex-col">
        <SidebarHeader className="gap-3 pt-3">
          <div className="flex items-center gap-2 px-1 group-data-[collapsible=icon]:px-0">
            <span className="flex size-8 shrink-0 items-center justify-center">
              <BrandMark />
            </span>
            <span className="font-heading text-base font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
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
                className="h-10 bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 hover:text-primary-foreground data-active:bg-primary data-active:text-primary-foreground"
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
                <span data-nav-label="">{m.nav_tailor()}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          {groups(attention).map((group, index) => {
            const headingId = `${idBase}-${group.id}`;
            return (
              <div key={group.id}>
                {index > 0 && <SidebarSeparator />}
                <SidebarGroup>
                  <SidebarGroupLabel id={headingId}>
                    {group.label}
                  </SidebarGroupLabel>
                  <SidebarMenu aria-labelledby={headingId}>
                    {group.items.map((item) => (
                      <SidebarMenuItem key={item.to}>
                        {item.soon ? (
                          /* Text, not a disabled link: nothing to navigate to,
                             so nothing focusable that does nothing. */
                          <span
                            data-nav-row=""
                            aria-label={item.label}
                            className="flex h-8 items-center gap-2 rounded-md p-2 text-sm text-muted-foreground opacity-70 group-data-[collapsible=icon]:size-8 [&_svg]:size-4 [&_svg]:shrink-0"
                          >
                            <item.icon />
                            <span
                              data-nav-label=""
                              className="truncate group-data-[collapsible=icon]:hidden"
                            >
                              {item.label}
                            </span>
                            <Badge
                              variant="secondary"
                              className="ml-auto group-data-[collapsible=icon]:hidden"
                            >
                              {m.nav_soon()}
                            </Badge>
                          </span>
                        ) : (
                          <SidebarMenuButton
                            tooltip={item.label}
                            isActive={item.owns(pathname)}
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
                            <span data-nav-label="">{item.label}</span>
                          </SidebarMenuButton>
                        )}
                        {!item.soon && Boolean(item.count) && (
                          <SidebarMenuBadge aria-hidden="true">
                            {item.count}
                          </SidebarMenuBadge>
                        )}
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroup>
              </div>
            );
          })}
        </SidebarContent>

        <SidebarFooter className="gap-2">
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
