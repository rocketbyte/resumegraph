import type { SVGProps } from 'react';

/**
 * The icon set (web-stitch-redesign, #19).
 *
 * The Stitch reference pulls Material Symbols from Google's font CDN. A
 * render-blocking third-party request in the app shell is a third-party
 * dependency on every page load and a failure mode when it is unreachable, so
 * the ~16 glyphs the design actually uses ship as inline paths instead. Adding
 * a glyph means adding a `d` here, not shipping a 200KB variable font.
 *
 * Paths are 24x24, stroke-based, and inherit `currentColor` — an icon is
 * colored by its container's text color, never by a literal.
 */
export type IconName =
  | 'description'
  | 'auto_fix'
  | 'mail'
  | 'settings'
  | 'dashboard'
  | 'upload'
  | 'forum'
  | 'fact_check'
  | 'check'
  | 'sparkle'
  | 'person'
  | 'send'
  | 'arrow_forward'
  | 'arrow_back'
  | 'add'
  | 'search'
  | 'menu'
  | 'left_panel'
  | 'lightbulb'
  | 'target'
  | 'work'
  | 'copy'
  | 'save'
  | 'download'
  | 'more'
  | 'lock'
  | 'visibility'
  | 'visibility_off'
  | 'edit'
  | 'label'
  | 'delete'
  | 'archive'
  | 'unarchive'
  | 'view_grid'
  | 'view_list'
  | 'translate'
  | 'logout'
  | 'unfold'
  | 'card'
  | 'palette'
  | 'sun'
  | 'moon';

const PATHS: Record<IconName, string> = {
  description:
    'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',
  /*
   * THE MODEL ACTS. A wand means the product is about to do something for you —
   * tailoring a resume to a posting, the changes the writer reports making.
   *
   * It is NOT an edit icon, and it was being used as one on "Edit resume" and
   * "Edit design", where nothing is automatic and the candidate does the work
   * themselves. An icon that promises a model and delivers a text field is a
   * small lie told at the moment somebody decides whether to press.
   */
  auto_fix:
    /*
     * REDRAWN to sit inside the viewBox.
     *
     * The old path put the left sparkle's point at x=0 exactly. A 1.75 stroke
     * is centred on the path, so ~0.9 units of it fell outside the box and the
     * renderer sliced it flat — the glyph read as lopsided, and worst in the
     * collapsed rail where it is the only thing in a filled tile. Every point
     * now sits at 2 or more from each edge, which is what the stroke needs.
     */
    'm4.5 19.5 8.5-8.5M13.5 6 18 10.5M6.5 4.2l.85 2 2 .85-2 .85-.85 2-.85-2-2-.85 2-.85zM18.2 14.2l.75 1.75 1.75.75-1.75.75-.75 1.75-.75-1.75L15.7 16.7l1.75-.75z',
  mail: 'M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5zM3.5 6.5l8.5 6 8.5-6',
  settings:
    'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M19.4 13a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-3-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 4 13H4a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 5.3 6l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 11 4V4a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 3 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 3H22a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1',
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  upload: 'M12 16V4m0 0L8 8m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2',
  forum:
    'M4 5.5A1.5 1.5 0 0 1 5.5 4h10A1.5 1.5 0 0 1 17 5.5v6A1.5 1.5 0 0 1 15.5 13H9l-5 4zM17 9h1.5A1.5 1.5 0 0 1 20 10.5v6A1.5 1.5 0 0 1 18.5 18H18v3l-3.5-3H10',
  fact_check:
    'M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM8 9h8M8 13h4M14.5 15.5l1.5 1.5 3-3',
  check: 'm5 13 4 4L19 7',
  /*
   * EDIT — the plain pencil, and the one glyph everybody already reads as edit.
   *
   * A page-with-a-pencil composite was tried first for "edit this document" and
   * rejected on measurement: rendered at the 16px these buttons actually use,
   * the page outline and the pencil collapse into an unreadable smudge. Detail
   * that only survives at 72px is decoration, not communication.
   */
  edit: 'M4 20h4.5L19 9.5 14.5 5 4 15.5zM13.5 6l4.5 4.5',
  /*
   * RENAME — a luggage tag, which is what a name is.
   *
   * It exists so the pencil can mean edit. The two sit in the same menu, and
   * before this they were a pencil for renaming and a wand for editing: the
   * wrong way round on both counts.
   */
  label:
    'M13.6 3.5H20a.5.5 0 0 1 .5.5v6.4l-8.8 8.8a1.5 1.5 0 0 1-2.1 0l-4.8-4.8a1.5 1.5 0 0 1 0-2.1zM17 7.5h.01',
  sparkle:
    'm12 3 2.2 5.3L20 10.5l-5.8 2.2L12 18l-2.2-5.3L4 10.5l5.8-2.2zM18.5 16l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 20a7 7 0 0 1 14 0',
  send: 'M4 12 20 4l-8 16-2-6z',
  arrow_forward: 'M5 12h14m-6-6 6 6-6 6',
  arrow_back: 'M19 12H5m6 6-6-6 6-6',
  add: 'M12 5v14M5 12h14',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4',
  menu: 'M4 7h16M4 12h16M4 17h16',
  // The sidebar itself, drawn: a panel with its rail marked off. One glyph
  // for both directions — which way it would go is in the label, and a
  // chevron that flips is a smaller target for the same information.
  left_panel:
    'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9.5 4v16',
  lightbulb:
    'M9 18h6M10 21h4M12 3a6 6 0 0 1 3.5 10.9c-.5.4-.8 1-.8 1.6V16h-5.4v-.5c0-.6-.3-1.2-.8-1.6A6 6 0 0 1 12 3',
  target:
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2',
  /*
   * A job — the posting a resume was written for.
   *
   * `target` was tried here first and is wrong at 16px: it is three concentric
   * circles, and the innermost one is small enough that the stroke closes it
   * into a dot, so the whole glyph reads as a dark blob rather than as
   * anything. It also already means "the role this run targets" in the
   * interview aside and on the library card, where it labels TEXT and has room
   * to be read.
   *
   * A briefcase carries "job" with no label at all, and at this size it is
   * three strokes with air between them.
   */
  work: 'M4.5 7.5h15A1.5 1.5 0 0 1 21 9v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V9a1.5 1.5 0 0 1 1.5-1.5M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3 12.5h18',
  copy: 'M9 9V5.5A1.5 1.5 0 0 1 10.5 4h8A1.5 1.5 0 0 1 20 5.5v8a1.5 1.5 0 0 1-1.5 1.5H15M5.5 9h8A1.5 1.5 0 0 1 15 10.5v8a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 4 18.5v-8A1.5 1.5 0 0 1 5.5 9',
  more: 'M12 6.5h.01M12 12h.01M12 17.5h.01',
  view_grid:
    'M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z',
  view_list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  /* A box with its lid: put away, not thrown out — the bin above is delete. */
  archive:
    'M4 5.5h16v4H4zM5.5 9.5v9A1.5 1.5 0 0 0 7 20h10a1.5 1.5 0 0 0 1.5-1.5v-9M10 13.5h4',
  unarchive:
    'M4 5.5h16v4H4zM5.5 9.5v9A1.5 1.5 0 0 0 7 20h10a1.5 1.5 0 0 0 1.5-1.5v-9M12 17.5v-5m-2.25 2.25L12 12.5l2.25 2.25',
  /* A bin: lid, body, and the two lines that make it read as a bin rather than
     as a cup at this size. */
  delete:
    'M4 7h16M10 4h4M9.5 11v6M14.5 11v6M6 7l1 12.5A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5L18 7',
  // A disk, because a check would read as "already saved" on a control whose
  // whole job is to say there is something left to do.
  save: 'M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1M8 4v5h7V4M8 14h8v7H8z',
  download:
    'M12 4v10m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2',
  // Two scripts, one glyph: the resume in another language (#100).
  translate: 'm5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1m14 20-5-10-5 10m2-4h6',
  lock: 'M8 10V7a4 4 0 0 1 8 0v3M6.5 10h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-7A1.5 1.5 0 0 1 6.5 10',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5',
  logout: 'M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 16l4-4-4-4M19 12H9',
  unfold: 'M8 9l4-4 4 4M8 15l4 4 4-4',
  card: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4',
  palette:
    'M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.8.7-1.4 1.5-1.4H16a5 5 0 0 0 5-5c0-4.4-4-8-9-8M7.5 12.5h0M9.5 8h0M14.5 8h0',
  // The password reveal pair. Drawn as one path each because `Icon` renders a
  // single `d` — the struck-through variant carries its slash as a subpath.
  visibility:
    'M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  visibility_off:
    'M4 4l16 16M9.9 6.3A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.4 4.1M6.7 8A16.6 16.6 0 0 0 2.5 12S6 18 12 18a9.6 9.6 0 0 0 3.6-.7M9.9 9.9a3 3 0 0 0 4.2 4.2',
};

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  /** Rendered size in px; defaults to 20 (the reference's inline icon size). */
  size?: number;
  /**
   * Accessible label. Omit for decorative icons sitting next to a text label —
   * the icon is then hidden from assistive tech rather than read as noise.
   */
  label?: string;
}

/** A single inline SVG glyph, colored by `currentColor`. */
export function Icon({ name, size = 20, label, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
