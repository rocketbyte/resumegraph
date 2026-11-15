import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  IconBriefcase,
  IconCalendar,
  IconChecklist,
  IconChevronDown,
  IconFiles,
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
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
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

interface NavParent {
  id: string;
  label: string;
  icon: TablerIcon;
  children: NavItem[];
}

type NavEntry = NavItem | NavParent;

const isParent = (entry: NavEntry): entry is NavParent => 'children' in entry;

/*
 * Four entries and no section headings (#159), the way resume and job-search
 * tools draw it: what you make (Documents: resumes and cover letters), the
 * search you send it out for (Job search: applications and the calendar),
 * then what all of it is drawn from: the profile, and the tests of its
 * skills. Documents first, where the app opens.
 */
function entries(attention = 0): NavEntry[] {
  return [
    {
      id: 'documents',
      label: m.nav_documents(),
      icon: IconFiles,
      children: [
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
      icon: IconBriefcase,
      children: [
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
  ];
}

const referral = (): NavItem => ({
  to: REFERRAL_PATH,
  label: m.nav_referral(),
  icon: IconGift,
  owns: (p) => p.startsWith(REFERRAL_PATH),
});

/* A sub-item's row: text only, on the parent's guide line. */
const SUB_ROW =
  'h-8 rounded-(--radius-md) px-3 text-sm font-medium text-(--color-text-muted) hover:bg-(--color-hover-tint) hover:text-(--color-text) data-active:bg-(--color-selected) data-active:font-semibold data-active:text-(--color-accent-ink) data-active:hover:bg-(--color-selected)';

const OPEN_KEY = 'cvgs.nav.open';

/* Which parents are open: all of them until the reader closes one. */
function readOpen(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(OPEN_KEY) ?? '{}');
  } catch {
    return {};
  }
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
  const { setOpenMobile, isMobile } = useSidebar();
  const idBase = useId();
  const navigate = () => {
    setOpenMobile(false);
    onNavigate();
  };
  /* The icon rail has no room for a sub-menu: every destination is an icon. */
  const rail = collapsed && !isMobile;
  const [open, setOpen] = useState(readOpen);
  const toggle = (id: string) =>
    setOpen((was) => {
      const next = { ...was, [id]: was[id] === false };
      try {
        localStorage.setItem(OPEN_KEY, JSON.stringify(next));
      } catch {
        /* Remembered where it can be; open by default where it cannot. */
      }
      return next;
    });

  /* One destination's row: a top-level entry, a rail icon, or Referral. */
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
          <SidebarGroup className="px-0 pt-2 pb-0">
            <SidebarMenu className="gap-0.5">
              {entries(attention)
                .flatMap((entry) =>
                  isParent(entry) && rail ? entry.children : [entry],
                )
                .map((entry) => {
                  if (!isParent(entry)) return row(entry);
                  const isOpen = open[entry.id] !== false;
                  const holdsCurrent = entry.children.some((c) =>
                    c.owns(pathname),
                  );
                  const subId = `${idBase}-${entry.id}`;
                  return (
                    <SidebarMenuItem key={entry.id}>
                      {/* Closed, the parent stands in for its current page. */}
                      <SidebarMenuButton
                        isActive={!isOpen && holdsCurrent}
                        className={ROW}
                        aria-expanded={isOpen}
                        aria-controls={subId}
                        onClick={() => toggle(entry.id)}
                      >
                        <entry.icon />
                        <span data-nav-label="" className={RAIL_FADE}>
                          {entry.label}
                        </span>
                        <IconChevronDown
                          aria-hidden="true"
                          className={cn(
                            'ms-auto size-4! text-(--color-text-subtle) transition-transform duration-(--dur-base)',
                            !isOpen && '-rotate-90',
                          )}
                        />
                      </SidebarMenuButton>
                      {isOpen && (
                        <SidebarMenuSub
                          id={subId}
                          className="mx-0 ms-[21px] mt-0.5 gap-0.5 border-(--color-border) py-0 ps-2.5 pe-0"
                        >
                          {entry.children.map((child) => (
                            <SidebarMenuSubItem key={child.to}>
                              <SidebarMenuSubButton
                                isActive={child.owns(pathname)}
                                className={SUB_ROW}
                                render={
                                  <Link
                                    to={child.to}
                                    onClick={(event) => {
                                      if (event.detail > 0)
                                        event.currentTarget.blur();
                                      navigate();
                                    }}
                                    aria-label={
                                      child.count
                                        ? m.nav_with_count({
                                            label: child.label,
                                            count: child.count,
                                          })
                                        : child.label
                                    }
                                    aria-current={
                                      child.owns(pathname) ? 'page' : undefined
                                    }
                                  />
                                }
                              >
                                <span>{child.label}</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      )}
                    </SidebarMenuItem>
                  );
                })}
            </SidebarMenu>
          </SidebarGroup>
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
