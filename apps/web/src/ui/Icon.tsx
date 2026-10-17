import type { SVGProps } from 'react';
import {
  IconArchive,
  IconArchiveOff,
  IconArrowLeft,
  IconArrowRight,
  IconBriefcase,
  IconBulb,
  IconCheck,
  IconChecklist,
  IconClock,
  IconCopy,
  IconCreditCard,
  IconDeviceFloppy,
  IconDotsVertical,
  IconDownload,
  IconEye,
  IconEyeOff,
  IconFileText,
  IconFlag,
  IconGripVertical,
  IconLanguage,
  IconLayoutDashboard,
  IconLayoutGrid,
  IconLayoutKanban,
  IconLayoutSidebar,
  IconList,
  IconLock,
  IconLogout,
  IconMail,
  IconMapPin,
  IconMenu2,
  IconMessages,
  IconMoon,
  IconPalette,
  IconPencil,
  IconPlus,
  IconSearch,
  IconSelector,
  IconSend,
  IconSettings,
  IconSparkles,
  IconSun,
  IconTag,
  IconTarget,
  IconTrash,
  IconUpload,
  IconUser,
  IconWand,
  IconX,
  type Icon as TablerIcon,
} from '@tabler/icons-react';

/**
 * The app's icon names, drawn from Tabler — the preset's icon set
 * (`web-redesign`, #123). Names are the app's own, so call sites say what the
 * icon MEANS (`auto_fix`: the model acts) rather than what it looks like.
 */
const ICONS = {
  description: IconFileText,
  auto_fix: IconWand,
  mail: IconMail,
  settings: IconSettings,
  dashboard: IconLayoutDashboard,
  upload: IconUpload,
  forum: IconMessages,
  fact_check: IconChecklist,
  check: IconCheck,
  sparkle: IconSparkles,
  person: IconUser,
  send: IconSend,
  arrow_forward: IconArrowRight,
  arrow_back: IconArrowLeft,
  add: IconPlus,
  search: IconSearch,
  menu: IconMenu2,
  left_panel: IconLayoutSidebar,
  lightbulb: IconBulb,
  target: IconTarget,
  work: IconBriefcase,
  copy: IconCopy,
  save: IconDeviceFloppy,
  download: IconDownload,
  more: IconDotsVertical,
  lock: IconLock,
  visibility: IconEye,
  visibility_off: IconEyeOff,
  edit: IconPencil,
  label: IconTag,
  delete: IconTrash,
  archive: IconArchive,
  unarchive: IconArchiveOff,
  view_grid: IconLayoutGrid,
  board: IconLayoutKanban,
  view_list: IconList,
  translate: IconLanguage,
  logout: IconLogout,
  unfold: IconSelector,
  card: IconCreditCard,
  palette: IconPalette,
  sun: IconSun,
  moon: IconMoon,
  clock: IconClock,
  flag: IconFlag,
  place: IconMapPin,
  drag: IconGripVertical,
  close: IconX,
} satisfies Record<string, TablerIcon>;

export type IconName = keyof typeof ICONS;

export interface IconProps extends Omit<
  SVGProps<SVGSVGElement>,
  'name' | 'ref'
> {
  name: IconName;
  /** Rendered size in px; defaults to 20. */
  size?: number;
  /**
   * Accessible label. Omit for decorative icons beside a text label — the icon
   * is then hidden from assistive tech rather than read as noise.
   */
  label?: string;
}

/** One inline SVG glyph, coloured by `currentColor`; no network request. */
export function Icon({ name, size = 20, label, ...rest }: IconProps) {
  const Glyph = ICONS[name];
  return (
    <Glyph
      size={size}
      stroke={1.75}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...rest}
    />
  );
}
