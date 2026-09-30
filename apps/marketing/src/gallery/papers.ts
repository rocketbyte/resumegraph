import { esc } from '../html.js';
import type { TemplatePreview } from './types.js';

/**
 * The gallery's papers: one preview per template, each drawn the way that
 * template draws a resume.
 *
 * Written from renderings of the REAL templates — the export bundle, printed by
 * headless Chromium — never from their stylesheets. Class names say what a rule
 * targets, not what the page looks like, and reading them once produced four
 * confident, wrong panels (`docs/marketing-template-previews.md`).
 *
 * Marketing-owned markup, not the real renderers: those render empty resumes
 * server-side, and `scope:marketing` may not depend on `scope:templates`. The
 * cost is drift — redesign a template, revisit its layout here.
 *
 * Shape: the SECTIONS are built once (`buildParts`), and each template is a
 * layout that places them — which side its rail is on, whether it has a band or
 * a sidebar, a monogram, logos, skill chips. Where two real templates share a
 * structure their layouts share a builder; where they differ, so do these.
 */

/** The section names a paper prints, in the page's language. */
export interface SectionHeadings {
  experience: string;
  skills: string;
  education: string;
  profile: string;
  links: string;
  certifications: string;
}

/** How a template sets one job. */
type EntryShape =
  /** Company bold, role beneath, dates right — Harvard, Ivy, Meridian, Cobalt. */
  | 'org-first'
  /** Role bold, then company in the accent · dates — the two-column family. */
  | 'role-meta'
  /** Role bold with dates right, company in the accent beneath — Classic. */
  | 'role-dated'
  /** Dates in a gutter beside a dot on a line — Timeline. */
  | 'timeline';

/** How a template sets its skills. */
type SkillsShape = 'list' | 'run' | 'ruled' | 'chips';

interface Parts {
  p: TemplatePreview;
  t: SectionHeadings;
  name: string;
  role: string;
  contact: string;
  /** One initial: Executive, Meridian, Cobalt. */
  ini: string;
  /** Two initials: the circular monogram of the two-column family. */
  initials: string;
  linkLine: string;
  profile: string;
  education: string;
  certs: string;
  custom: string;
  experience: (shape?: EntryShape, logos?: boolean) => string;
  skills: (shape?: SkillsShape) => string;
}

const heading = (label: string) => `<p class="tp__heading">${esc(label)}</p>`;
const section = (label: string, body: string) =>
  body ? `${heading(label)}${body}` : '';
const bulletList = (items: readonly string[]) =>
  `<ul class="tp__bullets">${items.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`;
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => [...w][0] ?? '')
    .join('');

function buildParts(p: TemplatePreview, t: SectionHeadings): Parts {
  const entry = (
    e: TemplatePreview['experience'][number],
    shape: EntryShape,
    logos: boolean,
  ) => {
    const logo = logos
      ? `<span class="tp__logo">${esc(initialsOf(e.org))}</span>`
      : '';
    const body = bulletList(e.bullets);
    switch (shape) {
      case 'role-meta':
        return `<li class="tp__entry${logos ? ' tp__entry--logo' : ''}">${logo}<div><p class="tp__org">${esc(e.title)}</p>
                <p class="tp__meta"><span class="tp__at">${esc(e.org)}</span> · ${esc(e.dates)}</p>${body}</div></li>`;
      case 'role-dated':
        return `<li class="tp__entry"><p class="tp__entry-head"><span class="tp__org">${esc(
          e.title,
        )}</span><span class="tp__when">${esc(e.dates)}</span></p>
                <p class="tp__at">${esc(e.org)}</p>${body}</li>`;
      case 'timeline':
        return `<li class="tp__entry tp__entry--tl"><span class="tp__when">${esc(
          e.dates,
        )}</span><div><p class="tp__org">${esc(e.title)}</p>
                <p class="tp__at">${esc(e.org)}</p>${body}</div></li>`;
      default:
        return `<li class="tp__entry">
                <p class="tp__entry-head"><span class="tp__org">${esc(
                  e.org,
                )}</span><span class="tp__when">${esc(e.dates)}</span></p>
                <p class="tp__role">${esc(e.title)}</p>
                ${body}</li>`;
    }
  };

  const eduList = p.education
    .map(
      (e) => `<li class="tp__entry">
                <p class="tp__entry-head"><span class="tp__org">${esc(
                  e.school,
                )}</span><span class="tp__when">${esc(e.dates)}</span></p>
                <p class="tp__role">${esc(e.degree)}</p></li>`,
    )
    .join('');

  const skillsBody = (shape: SkillsShape) => {
    if (shape === 'run') {
      return `<p class="tp__prose">${p.skills
        .map((g) => `<b>${esc(g.group)}:</b> ${esc(g.items)}`)
        .join(' · ')}</p>`;
    }
    if (shape === 'chips') {
      const items = p.skills.flatMap((g) => g.items.split(/\s*[·,]\s*/));
      return `<p class="tp__chips">${items
        .map((i) => `<span>${esc(i)}</span>`)
        .join('')}</p>`;
    }
    return `<ul class="tp__list${shape === 'ruled' ? ' tp__list--ruled' : ''}">${p.skills
      .map((g) => `<li>${esc(g.group)}: ${esc(g.items)}</li>`)
      .join('')}</ul>`;
  };

  return {
    p,
    t,
    name: esc(p.name),
    role: esc(p.role),
    contact: esc(p.contact),
    ini: esc([...p.name][0] ?? ''),
    initials: esc(initialsOf(p.name)),
    linkLine: p.links.length
      ? `<p class="tp__links">${p.links.map((k) => esc(k.label)).join(' · ')}</p>`
      : '',
    profile: section(t.profile, `<p class="tp__prose">${esc(p.summary)}</p>`),
    education: section(
      t.education,
      eduList ? `<ul class="tp__entries">${eduList}</ul>` : '',
    ),
    certs: section(
      t.certifications,
      p.certifications.length
        ? `<ul class="tp__list">${p.certifications
            .map((c) => `<li>${esc(c)}</li>`)
            .join('')}</ul>`
        : '',
    ),
    custom: p.custom
      .map(
        (sec) =>
          `${heading(sec.heading)}<ul class="tp__entries">${sec.entries
            .map(
              (e) => `<li class="tp__entry">
                <p class="tp__entry-head"><span class="tp__org">${esc(
                  e.title,
                )}</span></p>
                <p class="tp__role">${esc(e.detail)}</p></li>`,
            )
            .join('')}</ul>`,
      )
      .join(''),
    experience: (shape = 'org-first', logos = false) => {
      const items = p.experience.map((e) => entry(e, shape, logos)).join('');
      return section(
        t.experience,
        items ? `<ul class="tp__entries">${items}</ul>` : '',
      );
    },
    skills: (shape = 'list') => section(t.skills, skillsBody(shape)),
  };
}

type Layout = (x: Parts) => string;

/* ------------------------------------------------ shared structures ------- */

/** The circular two-letter monogram of the two-column family. */
const disc = (x: Parts) => `<span class="tp__disc">${x.initials}</span>`;

/** Name, headline and contact stacked at the top left. */
const identity = (x: Parts) =>
  `<div class="tp__identity"><span class="tp__name">${x.name}</span>
                <span class="tp__headline">${x.role}</span>
                <span class="tp__contact">${x.contact}</span>${x.linkLine}</div>`;

/** A main column beside a rail. `rail: 'left'` puts the rail first. */
const columns = (main: string, rail: string, side: 'left' | 'right') =>
  side === 'left'
    ? `<div class="tp__cols tp__cols--rail-left"><aside class="tp__rail">${rail}</aside><div class="tp__main">${main}</div></div>`
    : `<div class="tp__cols"><div class="tp__main">${main}</div><aside class="tp__rail">${rail}</aside></div>`;

/*
 * The two-column family: identity + disc on top, then a main column and a
 * rail. Double Column (with or without logos), Modern and Stylish share this
 * structure and differ in which sections sit where, and on which side.
 */
const twoColumn =
  (opts: {
    side: 'left' | 'right';
    main: (x: Parts) => string;
    rail: (x: Parts) => string;
  }): Layout =>
  (x) =>
    `<header class="tp__head">${identity(x)}${disc(x)}</header>
              ${columns(opts.main(x), opts.rail(x), opts.side)}`;

/*
 * A full-height sidebar in the template's colour: Elegant (right) and Polished
 * (left). The sidebar's type sets its own ink — it sits on a dark ground.
 */
const sidebar =
  (opts: {
    side: 'left' | 'right';
    main: (x: Parts) => string;
    rail: (x: Parts) => string;
  }): Layout =>
  (x) =>
    `<div class="tp__cols tp__cols--sidebar${opts.side === 'left' ? ' tp__cols--rail-left' : ''}">${
      opts.side === 'left'
        ? `<aside class="tp__rail">${opts.rail(x)}</aside><div class="tp__main">${opts.main(x)}</div>`
        : `<div class="tp__main">${opts.main(x)}</div><aside class="tp__rail">${opts.rail(x)}</aside>`
    }</div>`;

/* ----------------------------------------------------------- layouts ------ */

const LAYOUTS: Record<string, Layout> = {
  /*
   * Harvard. Sans-serif — not the serif the class name suggests. A large
   * letter-spaced name over a centred headline and a pipe-separated contact
   * line, then headings underlined edge to edge.
   */
  harvard: (x) => `<header class="tp__head">
                <p class="tp__name">${x.name}</p>
                <p class="tp__contact">${x.contact}</p>
                <p class="tp__contact">${x.role}</p>
                ${x.linkLine}
              </header>
              ${x.profile}${x.experience()}${x.education}${x.skills()}${x.certs}${x.custom}`,

  /*
   * Executive. A deep navy band: a single-initial square monogram beside the
   * name, with location and contact stacked under it in the band itself.
   */
  executive: (x) => `<header class="tp__band">
                <span class="tp__monogram">${x.ini}</span>
                <span class="tp__identity">
                  <span class="tp__name">${x.name}</span>
                  <span class="tp__where">${x.role}</span>
                  <span class="tp__where">${x.contact}</span>
                </span>
              </header>
              <div class="tp__body">
                ${x.linkLine}${x.profile}${x.skills()}${x.experience()}${x.education}${x.certs}${x.custom}
              </div>`,

  /*
   * Meridian. A charcoal crown with a rule-flanked initial over a serif name,
   * then a NAVY contact strip, then main beside a ruled aside.
   */
  meridian: (x) => `<header class="tp__crown">
                <span class="tp__monogram"><i></i>${x.ini}<i></i></span>
                <span class="tp__name">${x.name}</span>
              </header>
              <p class="tp__strip">${x.contact}</p>
              <div class="tp__split">
                <div class="tp__main">${x.profile}${x.experience()}${x.education}</div>
                <aside class="tp__aside">${x.skills()}${x.certs}${x.linkLine}${x.custom}</aside>
              </div>`,

  /*
   * Cobalt. A hexagonal crest beside a serif name, contact ranged right, a
   * rule beneath — then a NARROW left column against a wide experience column.
   */
  cobalt: (x) => `<header class="tp__head">
                <span class="tp__crest">
                  <svg viewBox="0 0 107 93" aria-hidden="true"><polygon
                    points="27.18,0.92 79.82,0.92 106.13,46.5 79.82,92.08 27.18,92.08 0.87,46.5"
                    fill="none" stroke="currentColor" stroke-width="3" /></svg>
                  <span class="tp__initials">${x.ini}</span>
                </span>
                <span class="tp__name">${x.name}</span>
                <span class="tp__contact">${x.contact}</span>
              </header>
              <div class="tp__split">
                <div class="tp__aside">${x.profile}${x.skills()}${x.certs}${x.linkLine}</div>
                <div class="tp__main">${x.experience()}${x.education}${x.custom}</div>
              </div>`,

  /*
   * Ivy. Harvard's single column, but everything centred — the name, the
   * headline and every section heading, each over a black rule.
   */
  ivy: (x) => `<header class="tp__head">
                <p class="tp__name">${x.name}</p>
                <p class="tp__headline">${x.role}</p>
                <p class="tp__contact">${x.contact}</p>
                ${x.linkLine}
              </header>
              ${x.profile}${x.experience()}${x.education}${x.custom}${x.skills('run')}${x.certs}`,

  /*
   * Classic. Left-aligned name in sentence case, quiet uppercase headings with
   * no rules, the role bold with its dates right and the company in green.
   */
  classic: (x) => `<header class="tp__head">${identity(x)}</header>
              ${x.profile}${x.experience('role-dated')}${x.education}${x.custom}${x.skills('run')}${x.certs}`,

  /*
   * Compact. The name and a blue headline, then a wide main column beside a
   * narrow right rail whose skills are a ruled list.
   */
  compact: (x) => `<header class="tp__head">${identity(x)}</header>
              ${columns(
                `${x.profile}${x.experience('role-meta')}${x.education}`,
                `${x.custom}${x.skills('ruled')}${x.certs}`,
                'right',
              )}`,

  /*
   * Timeline. One column; each job hangs off a dot on a vertical line, its
   * dates in the gutter to the left. Amber accent.
   */
  timeline: (x) => `<header class="tp__head">${identity(x)}</header>
              ${x.profile}${x.experience('timeline')}${x.education}${x.custom}${x.skills('chips')}${x.certs}`,

  /* Modern. Main left, rail right with the summary on top; orange accent. */
  modern: twoColumn({
    side: 'right',
    main: (x) => `${x.experience('role-meta')}${x.education}`,
    rail: (x) => `${x.profile}${x.custom}${x.skills('ruled')}${x.certs}`,
  }),

  /* Stylish. The same frame with the rail on the LEFT, skills as boxed chips. */
  stylish: twoColumn({
    side: 'left',
    main: (x) => `${x.profile}${x.experience('role-meta')}${x.education}`,
    rail: (x) => `${x.custom}${x.skills('chips')}${x.certs}`,
  }),

  /*
   * Creative. A full-width navy band carrying the name, headline, contact and
   * an outlined disc — then main left, rail right.
   */
  creative: (x) => `<header class="tp__band">${identity(x)}${disc(x)}</header>
              ${columns(
                `${x.experience('role-meta')}${x.education}`,
                `${x.profile}${x.custom}${x.skills('chips')}${x.certs}`,
                'right',
              )}`,

  /*
   * Contemporary. A left rail opening with the disc and the contact details;
   * the name in regular weight with its headline in a green pill on the right.
   */
  contemporary: (x) =>
    columns(
      `<header class="tp__head"><span class="tp__name">${x.name}</span><span class="tp__pill">${x.role}</span></header>${x.experience()}${x.education}`,
      `${disc(x)}<p class="tp__contact">${x.contact}</p>${x.linkLine}${x.profile}${x.custom}${x.skills('run')}${x.certs}`,
      'left',
    ),

  /* Double Column. Summary and jobs left; achievements and ruled skills right. */
  'double-column': twoColumn({
    side: 'right',
    main: (x) => `${x.profile}${x.experience('role-meta')}${x.education}`,
    rail: (x) => `${x.custom}${x.skills('ruled')}${x.certs}`,
  }),

  /* Double Column with Logos. The same, each job beside a logo square. */
  'double-column-logos': twoColumn({
    side: 'right',
    main: (x) => `${x.profile}${x.experience('role-meta', true)}${x.education}`,
    rail: (x) => `${x.custom}${x.skills('chips')}${x.certs}`,
  }),

  /* Elegant. A navy sidebar on the right carrying the disc; main on white. */
  elegant: sidebar({
    side: 'right',
    main: (x) =>
      `${identity(x)}${x.profile}${x.experience('role-meta')}${x.education}`,
    rail: (x) => `${disc(x)}${x.custom}${x.skills('run')}${x.certs}`,
  }),

  /* Elegant with Logos. The same, each job beside a logo square. */
  'elegant-logos': sidebar({
    side: 'right',
    main: (x) =>
      `${identity(x)}${x.profile}${x.experience('role-meta', true)}${x.education}`,
    rail: (x) => `${disc(x)}${x.custom}${x.skills('run')}${x.certs}`,
  }),

  /*
   * Polished. A deep green sidebar on the LEFT, the name at its top in white;
   * the headline and contact open the main column.
   */
  polished: sidebar({
    side: 'left',
    main: (x) =>
      `<p class="tp__headline">${x.role}</p><p class="tp__contact">${x.contact}</p>${x.linkLine}${x.profile}${x.experience('role-meta')}${x.education}${x.skills('run')}`,
    rail: (x) => `<p class="tp__name">${x.name}</p>${x.custom}${x.certs}`,
  }),
};

/** The templates the gallery can draw — asserted against the catalog. */
export const PAPER_IDS: readonly string[] = Object.keys(LAYOUTS);

/**
 * One preview: the WHOLE document, drawn as that template draws it. A panel
 * that stopped half way down reads as an empty resume, so every section the
 * record carries is drawn.
 */
export function renderTemplatePaper(
  id: string,
  preview: TemplatePreview,
  headings: SectionHeadings,
): string {
  const layout = LAYOUTS[id];
  if (!layout) throw new Error(`No preview layout for template ${id}`);
  return layout(buildParts(preview, headings));
}
