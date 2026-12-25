import { useId } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  IconCalendar,
  IconChecklist,
  IconFileText,
  IconGift,
  IconPuzzle,
  IconLayoutKanban,
  IconMail,
  IconSparkles,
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
import { GetStartedCard } from './GetStartedCard.js';
import type { GetStartedClient } from '../api.js';
import { PlanChip } from './PlanChip.js';
import { ShellToggle } from './ShellControls.js';
import { useSidebarCollapse } from './SidebarCollapse.js';
import { m } from '../i18n/index.js';
import { useAttentionCount } from '../features/reminders/upNext.js';
import { useSuggestionCount } from '../features/google-calendar/googleCalendar.js';
import { BrandMark } from '@/components/BrandMark';
import { cn } from '@/lib/utils';
import { RAIL_FADE } from './shellStyles.js';
import {
  extensionStoreUrl,
  inChromium,
} from '../features/extension/ExtensionPromo.js';

export interface SidebarProps {
  usage: UsageView | null;
  profile: UserProfile | null;
  /** Kept for callers; the drawer on narrow viewports is the sidebar's own sheet. */
  open?: boolean;
  /** Called when a nav item is chosen. */
  onNavigate: () => void;
  email?: string;
  signOut?: () => Promise<void>;
  /** The Get started checklist (#170); without it the card is not drawn. */
  getStartedClient?: GetStartedClient;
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
  /** The row's name with its count, when it is not things needing attention. */
  countLabel?: (count: number) => string;
}

/** Creating a new document belongs to Tailor to Job, not to the library. */
const TAILOR_PATH = '/resumes/new';

const isTailoring = (p: string): boolean =>
  p === TAILOR_PATH || /^\/resumes\/[^/]+\/interview$/.test(p);

const GLOBAL_RESUME_PATH = '/global-resume';
const REFERRAL_PATH = '/referral';

/*
 * One destination's row, shared by the groups and Referral: a 40px target
 * with 8px corners, its icon set in a small tile and its label in the body
 * ink at 14px, medium weight.
 *
 * At rest a row is a plain grey icon and a dark label; under the pointer it
 * takes a light wash and the icon darkens. Where you are, the icon's tile fills
 * with the product's blue and the icon turns white, the row keeps a light tint
 * of the same blue and its label goes to semibold. One mark, readable at a
 * glance and on the folded rail, where the tile is all that shows. Colour is
 * the only motion.
 *
 * On the icon rail the padding does not change, so the tiles stay put as the
 * rail folds and sit on the brand mark's centre line.
 */
const ROW =
  'h-10 gap-3 rounded-(--radius-md) px-1.5 text-sm font-medium tracking-[-0.01em] text-(--color-text) transition-colors duration-(--dur-fast) ease-(--ease-out) hover:bg-(--color-surface-2) active:bg-(--color-surface-3) data-active:bg-(--color-brand-weak) data-active:font-semibold data-active:text-(--color-accent-ink) data-active:hover:bg-(--color-brand-weak) focus-visible:ring-2 focus-visible:ring-(--color-focus-ring) group-data-[collapsible=icon]:size-auto! group-data-[collapsible=icon]:h-10! group-data-[collapsible=icon]:w-full! group-data-[collapsible=icon]:px-1.5! group-data-[collapsible=icon]:py-0! [&>[data-nav-label]]:flex-1 [&>[data-nav-label]]:text-clip';

/*
 * Tailor to a job, the product's one action, at the head of the rail: the
 * rail's only solid fill, so it can never be mistaken for the current page
 * (a tint). A plain primary button, white icon and label, no tile. Same
 * height and icon column as the rows, so it folds to the same square.
 */
const TAILOR =
  'h-10 gap-3 rounded-(--radius-lg) bg-(--color-brand) px-1.5 text-sm font-semibold tracking-[-0.01em] text-(--color-on-brand) transition-colors duration-(--dur-fast) ease-(--ease-out) hover:bg-(--color-brand-hover) hover:text-(--color-on-brand) active:bg-(--color-brand-hover) active:text-(--color-on-brand) focus-visible:ring-2 focus-visible:ring-(--color-focus-ring) focus-visible:ring-offset-2 group-data-[collapsible=icon]:size-auto! group-data-[collapsible=icon]:h-10! group-data-[collapsible=icon]:w-full! group-data-[collapsible=icon]:px-1.5! group-data-[collapsible=icon]:py-0!';
const TAILOR_TILE =
  'grid size-8 shrink-0 place-items-center [&_svg]:size-5 [&_svg]:stroke-2';

/*
 * The icon's slot. Where you are, the row's light blue tint and the icon and
 * label in the brand's ink are the one mark — no second, filled tile.
 */
const TILE =
  'grid size-8 shrink-0 place-items-center rounded-(--radius-md) text-(--color-text-subtle) transition-[background-color,color,box-shadow] duration-(--dur-fast) ease-(--ease-out) group-hover/menu-button:text-(--color-text) group-data-active/menu-button:bg-(--color-brand) group-data-active/menu-button:text-(--color-on-brand) group-data-active/menu-button:shadow-[0_2px_6px_-2px_color-mix(in_oklab,var(--color-brand)_55%,transparent)] [&_svg]:size-5 [&_svg]:stroke-[1.75] group-data-active/menu-button:[&_svg]:size-[18px] group-data-active/menu-button:[&_svg]:stroke-2';

/*
 * A row's count (#127), drawn for the eye; the link's name already says it.
 * A pill at the row's end when the rail is open, a dot on the icon when it
 * is folded. Both in the brand's colour.
 */
const COUNT =
  'ms-auto min-w-5 rounded-(--radius-full) bg-(--color-brand) px-1.5 text-center text-[0.6875rem]/5 font-semibold text-(--color-on-brand) tabular-nums';
const COUNT_DOT =
  'pointer-events-none absolute -top-1 -right-1 size-2.5 rounded-full bg-(--color-brand) ring-2 ring-(--color-surface) opacity-0 transition-opacity duration-150 group-data-[collapsible=icon]:opacity-100';

export const displayName = (email: string | undefined): string =>
  profileDisplayName({ email });

interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

/*
 * Two labelled groups, ordered by use. Workspace is the daily loop, top to
 * bottom in the order the work happens: write the resume, add its letter,
 * send it and track it, then the interviews and follow-ups it brings. Your
 * career holds the foundations visited less often: the profile every resume
 * is drawn from, then the tests of its skills. Referral stands apart at the
 * foot (#159). Two to four rows a group: a heading over two rows was more
 * structure than six destinations need. Every row is a link and every group
 * is always open: a heading that only toggles would read as a page that does
 * not open.
 */
function groups(attention: number, suggestions: number): NavGroup[] {
  return [
    {
      id: 'workspace',
      label: m.nav_group_workspace(),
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
          count: suggestions,
          countLabel: (count) =>
            m.nav_calendar_count({ label: m.nav_calendar(), count }),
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
 * A group's heading: small, in sentence case and the subtle grey, a label for
 * the rows below rather than one more line to read. On the icon rail it keeps its height, invisible,
 * so the groups stay apart and the icons do not jump as the rail folds.
 */
const GROUP_LABEL =
  'mb-1 h-5 px-3 text-[0.6875rem] font-semibold tracking-[0.06em] text-(--color-text-subtle) uppercase group-data-[collapsible=icon]:hidden';

/** Primary navigation: an icon rail when collapsed, a sheet on a phone. */
export function Sidebar({
  usage,
  profile,
  onNavigate,
  email,
  signOut,
  getStartedClient,
}: SidebarProps) {
  const { pathname } = useLocation();
  const { collapsed } = useSidebarCollapse();
  const attention = useAttentionCount();
  const suggestions = useSuggestionCount();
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
              !item.count
                ? item.label
                : item.countLabel
                  ? item.countLabel(item.count)
                  : m.nav_with_count({ label: item.label, count: item.count })
            }
            aria-current={item.owns(pathname) ? 'page' : undefined}
          />
        }
      >
        <span className={TILE} aria-hidden="true">
          <item.icon />
          {item.count ? <span className={COUNT_DOT} /> : null}
        </span>
        <span data-nav-label="" className={RAIL_FADE}>
          {item.label}
        </span>
        {item.count ? (
          <span className={cn(COUNT, RAIL_FADE)} aria-hidden="true">
            {item.count > 99 ? '99+' : item.count}
          </span>
        ) : null}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    // The rail as the product has always drawn it: a surface card inset from
    // the page by the app frame and lifted off it by a soft shadow, the brand
    // and Tailor to a job at the top, the destinations in two labelled groups,
    // the Get started checklist while it is open, then Referral,
    // and the plan (on its own white card) and the person together on one
    // soft card at the foot, the same width and corners as the checklist.
    <SidebarRoot
      variant="floating"
      collapsible="icon"
      id="shell-sidebar"
      className="border-e border-(--color-border) p-0 [&>[data-slot=sidebar-inner]]:rounded-none [&>[data-slot=sidebar-inner]]:ring-0 [&>[data-slot=sidebar-inner]]:shadow-none"
    >
      <nav
        aria-label={m.nav_primary()}
        className="flex h-full flex-col gap-1.5 overflow-hidden bg-(--color-surface) px-3.5 pt-[22px] pb-[18px]"
      >
        {/* The toggle sits with the brand, as the header's trailing control,
            with no fill until the pointer reaches it; collapsed, it stacks
            under the mark so the icon rail keeps it. */}
        <SidebarHeader className="flex-row items-center gap-1 p-0 pb-5 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:items-start group-data-[collapsible=icon]:gap-3">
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
          <ShellToggle className="ml-auto hidden text-(--color-text-subtle) hover:bg-(--color-surface-2) hover:text-(--color-text) aria-expanded:bg-transparent aria-expanded:hover:bg-(--color-surface-2) md:inline-flex group-data-[collapsible=icon]:ml-[6px]" />
        </SidebarHeader>

        {/* The one action the product exists for, heading the rail on a wide
            screen. A phone keeps the floating button, since its rail is a
            drawer. */}
        <SidebarMenu className="pb-5 group-data-[collapsible=icon]:pb-3">
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={m.nav_tailor_action()}
              className={TAILOR}
              render={<Link to="/resumes/new" onClick={() => navigate()} />}
            >
              <span className={TAILOR_TILE}>
                <IconSparkles aria-hidden="true" />
              </span>
              <span data-nav-label="" className={RAIL_FADE}>
                {m.nav_tailor_action()}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <SidebarContent className="gap-5 pt-1 group-data-[collapsible=icon]:gap-2">
          {groups(attention, suggestions).map((group) => {
            const headingId = `${idBase}-${group.id}`;
            return (
              <SidebarGroup
                key={group.id}
                className="p-0 group-data-[collapsible=icon]:not-first:border-t group-data-[collapsible=icon]:not-first:border-(--color-border) group-data-[collapsible=icon]:not-first:pt-2"
              >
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
          {/* The Get started checklist (#170), at the foot of the scrolling
              list: on a short screen it scrolls with the rows rather than
              covering them. */}
          <div className="mt-auto">
            {getStartedClient && (
              <GetStartedCard
                client={getStartedClient}
                profile={profile}
                onNavigate={navigate}
              />
            )}
          </div>
        </SidebarContent>

        {/* The foot, under one hairline: Referral, the plan and the person;
            folded, the control that opens the rail again sits here too, where
            the hand already is. */}
        <SidebarFooter className="gap-1 p-0 pt-1">
          <SidebarMenu>
            {row(referral())}
            {/* The Chrome extension, where it can be installed: off to the
                store in a new tab, drawn like every other row. */}
            {inChromium() && (
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={m.nav_extension()}
                  className={ROW}
                  render={
                    <a
                      href={extensionStoreUrl()}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={m.nav_extension()}
                      onClick={(event) => {
                        if (event.detail > 0) event.currentTarget.blur();
                      }}
                    />
                  }
                >
                  <span className={TILE} aria-hidden="true">
                    <IconPuzzle />
                  </span>
                  <span data-nav-label="" className={RAIL_FADE}>
                    {m.nav_extension()}
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}
          </SidebarMenu>
          {/* The plan and the person, in their own card as before. */}
          <div className="mx-0.5 flex flex-col gap-0.5 rounded-(--radius-lg) bg-(--color-surface-2) p-1 transition-colors duration-(--dur-base) ease-(--ease-out) group-data-[collapsible=icon]:-mx-1 group-data-[collapsible=icon]:bg-transparent">
            <PlanChip usage={usage} collapsed={collapsed} />
            <AccountMenu
              name={profileDisplayName(profile, m.account_fallback_name())}
              email={email ?? profile?.email}
              signOut={signOut}
              onNavigate={navigate}
              collapsed={collapsed}
            />
          </div>
        </SidebarFooter>
      </nav>
    </SidebarRoot>
  );
}
