import {
  APPENDABLE_SECTIONS,
  applyPresentation,
  asResumeObject,
  isPresentDate,
  isHideEdit,
  isReorderEdit,
  isSetEdit,
  readAtPath,
  ResumeEditsSchema,
  type ResumeEdit,
  type ResumeObject,
  type ResumePresentation,
  type Slot,
} from '@resumekit/schema';
import { roleKey } from './attribution.js';
import { normalizeUrl } from './merge.js';
import type { TailoredResume } from './tailoring.js';

/**
 * Moving a candidate's edits onto a rewritten resume.
 *
 * A presentation addresses the writer's lists by position, and a rewrite is free
 * to return them in another order. So every edit, format, ordering and hidden
 * entry is moved to the entry it was made on, recognised by what it IS — never
 * by where it sits, and never by the text the candidate typed over it.
 *
 * Pure: no model, no clock, no storage.
 */

type Section = (typeof APPENDABLE_SECTIONS)[number] | 'custom_sections';
const SECTIONS: readonly Section[] = [
  ...APPENDABLE_SECTIONS,
  'custom_sections',
];

/** `normalizeBullet` that keeps every script, and the `+`/`#` of "C++" and "C#". */
const plain = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}+#]+/gu, ' ')
    .trim();

/** Beyond Latin, `roleKey` drops the letters that tell two employers apart. */
const BEYOND_LATIN = /[^\p{Script=Latin}\p{Script=Common}\p{M}]/u;

type Entry<S extends Section> = ResumeObject[S][number];

const identity: { [S in Section]: (entry: Entry<S>) => string } = {
  experience: (e) =>
    BEYOND_LATIN.test(e.company + e.title)
      ? [plain(e.company), plain(e.title), e.start, e.end].join('|')
      : roleKey(e),
  education: (e) =>
    [e.school, e.degree ?? '', e.field ?? ''].map(plain).join('|'),
  skills: (g) => plain(g.category),
  links: (l) => normalizeUrl(l.url),
  certifications: (c) => plain(c),
  achievements: (a) => plain(a.title),
  courses: (c) => plain(c.title),
  passions: (p) => plain(p.title),
  languages: (l) => plain(l.name),
  custom_sections: (s) => plain(s.heading),
};

/** Previous index → new index. Identical entries first, then the same identity. */
function pairEntries(
  previous: readonly unknown[],
  next: readonly unknown[],
  key: (entry: never) => string,
): Map<number, number> {
  const pairs = new Map<number, number>();
  const taken = new Set<number>();
  for (const of of [JSON.stringify, key as (entry: unknown) => string]) {
    previous.forEach((entry, i) => {
      if (pairs.has(i)) return;
      const wanted = of(entry);
      const j = next.findIndex((n, at) => !taken.has(at) && of(n) === wanted);
      if (j === -1) return;
      pairs.set(i, j);
      taken.add(j);
    });
  }
  return pairs;
}

/**
 * A looser identity, for what `identity` leaves unpaired: a role at one employer
 * over one period however its title and “Present” are worded (a translated
 * resume comes back in its first language), a degree whose field was reworded, a
 * skills group renamed around the same skills.
 */
const looser: { [S in Section]?: (entry: Entry<S>) => string } = {
  experience: (e) =>
    [plain(e.company), e.start, isPresentDate(e.end) ? 'present' : e.end].join(
      '|',
    ),
  education: (e) => `${plain(e.school)}|${plain(e.degree ?? '')}`,
  skills: (g) => g.items.map(plain).sort().join('|'),
};

/** What is left over pairs by `key`, when one entry on each side alone has it. */
function pairAlike(
  previous: readonly unknown[],
  next: readonly unknown[],
  pairs: Map<number, number>,
  key: (entry: never) => string,
): void {
  const of = key as (entry: unknown) => string;
  const taken = new Set(pairs.values());
  const left = previous.flatMap((e, i) =>
    pairs.has(i) ? [] : [{ key: of(e), i }],
  );
  const free = next.flatMap((e, j) =>
    taken.has(j) ? [] : [{ key: of(e), j }],
  );
  for (const { key: wanted, i } of left) {
    if (left.filter((o) => o.key === wanted).length > 1) continue;
    const [match, ...others] = free.filter((o) => o.key === wanted);
    if (match && others.length === 0) pairs.set(i, match.j);
  }
}

/** `experience.2.bullets.0` → the section, the entry's index, and the rest. */
function entryPath(
  path: string,
): { section: Section; index: number; rest: string[] } | undefined {
  const [head, at, ...rest] = path.split('.');
  const section = SECTIONS.find((s) => s === head);
  if (!section || at === undefined || !/^\d+$/.test(at)) return undefined;
  return { section, index: Number(at), rest };
}

const joinPath = (section: Section, index: number, rest: string[]): string =>
  [section, index, ...rest].join('.');

/** The draft with every value and addition, in the writer's order. */
const unordered = (base: ResumeObject, edits: readonly ResumeEdit[]) =>
  applyPresentation(
    base,
    edits.filter((e) => !isReorderEdit(e) && !isHideEdit(e)),
  );

/**
 * The bullets, by new role index, written from an answer the previous version
 * had placed nowhere — what a follow-up (or a retry of one) added.
 */
function newAnswerBullets(
  previous: TailoredResume,
  next: TailoredResume,
): Map<number, string[]> {
  const used = new Set(
    previous.answer_placements.flatMap((p) => p.requirement_ids),
  );
  const found = new Map<number, string[]>();
  for (const p of next.answer_placements) {
    if (p.bullet_index === undefined) continue;
    if (p.requirement_ids.every((id) => used.has(id))) continue;
    const bullet =
      next.resume_object.experience[p.entry_index]?.bullets[p.bullet_index];
    if (!bullet) continue;
    found.set(p.entry_index, [...(found.get(p.entry_index) ?? []), bullet]);
  }
  return found;
}

/**
 * The presentation of `previous`, addressed to `next`.
 *
 * @throws when what results is not a presentation `next` can carry.
 */
export function carryPresentation(
  previous: TailoredResume,
  presentation: ResumePresentation,
  next: TailoredResume,
): ResumePresentation {
  const before = asResumeObject(previous.resume_object);
  const after = asResumeObject(next.resume_object);
  const { edits } = presentation;
  const shownBefore = unordered(before, edits);

  const pairs = new Map(
    SECTIONS.map((s) => [s, pairEntries(before[s], after[s], identity[s])]),
  );
  for (const section of SECTIONS) {
    const found = pairs.get(section);
    const key = looser[section];
    if (found && key) pairAlike(before[section], after[section], found, key);
  }

  /* A changed entry the new version no longer has becomes the candidate's own.
     One they had hidden was not on the page, so there is nothing to keep. */
  const hidden = new Set(
    edits.filter(isHideEdit).map((e) => `${e.section}.${e.base}`),
  );
  const refs = new Set(edits.flatMap((e) => ('ref' in e ? [e.ref] : [])));
  const kept: ResumeEdit[] = [];
  const keptAt = new Map<string, { ref: string; index: number }>();
  for (const section of APPENDABLE_SECTIONS) {
    // Additions sit after the writer's entries; kept ones go after those.
    let at =
      after[section].length +
      shownBefore[section].length -
      before[section].length;
    before[section].forEach((_, i) => {
      if (pairs.get(section)?.has(i) || hidden.has(`${section}.${i}`)) return;
      const changed = edits.some((e) => {
        if (!isSetEdit(e)) return false;
        const target = entryPath(e.path);
        return target?.section === section && target.index === i;
      });
      if (!changed) return;

      let entry: unknown = shownBefore[section][i];
      if (section === 'skills') {
        const listed = new Set(after.skills.flatMap((g) => g.items.map(plain)));
        const group = shownBefore.skills[i];
        const items = group?.items.filter((item) => !listed.has(plain(item)));
        if (!items?.length) return;
        entry = { ...group, items };
      }

      let n = kept.length + 1;
      while (refs.has(`kept-${n}`)) n += 1;
      const ref = `kept-${n}`;
      refs.add(ref);
      kept.push({ kind: 'append', ref, section, entry, author: 'candidate' });
      keptAt.set(`${section}.${i}`, { ref, index: at });
      at += 1;
    });
  }

  /** Where a path points now, or `undefined` when there is nothing to point at. */
  const move = (path: string): string | undefined => {
    const target = entryPath(path);
    if (!target) return path;
    const { section, index, rest } = target;
    const base = before[section].length;
    if (index >= base) {
      // Into an addition — or, past the last of them, into nothing.
      if (index >= (shownBefore[section]?.length ?? 0)) return undefined;
      return joinPath(section, index - base + after[section].length, rest);
    }
    const to =
      pairs.get(section)?.get(index) ??
      keptAt.get(`${section}.${index}`)?.index;
    return to === undefined ? undefined : joinPath(section, to, rest);
  };

  /* A role whose bullets the candidate changed keeps their list — as it was
     shown — with the new answers' bullets after it. */
  const answered = newAnswerBullets(previous, next);
  const bulletLists = new Map<string, string[]>();
  for (const [i, j] of pairs.get('experience') ?? []) {
    const list = `experience.${i}.bullets`;
    const changed = edits.some(
      (e) => isSetEdit(e) && (e.path === list || e.path.startsWith(`${list}.`)),
    );
    if (!changed) continue;
    const bullets = [...(shownBefore.experience[i]?.bullets ?? [])];
    const stated = new Set(bullets.map(plain));
    for (const bullet of answered.get(j) ?? []) {
      if (stated.has(plain(bullet))) continue;
      stated.add(plain(bullet));
      bullets.push(bullet);
    }
    bulletLists.set(`experience.${j}.bullets`, bullets);
  }

  const moved: ResumeEdit[] = [];
  for (const edit of edits) {
    if (isSetEdit(edit)) {
      const path = move(edit.path);
      if (path === undefined) continue;
      // Replaced by the whole list, below.
      if (bulletLists.has(path.split('.').slice(0, 3).join('.'))) continue;
      // A kept entry already carries its values.
      const target = entryPath(edit.path);
      if (target && keptAt.has(`${target.section}.${target.index}`)) continue;
      moved.push({ ...edit, path });
    } else if (isHideEdit(edit)) {
      const base = pairs.get(edit.section)?.get(edit.base);
      if (base !== undefined) moved.push({ ...edit, base });
    } else if (isReorderEdit(edit)) {
      const order = edit.order.flatMap((slot): Slot[] => {
        if ('ref' in slot) return [slot];
        const base = pairs.get(edit.section)?.get(slot.base);
        if (base !== undefined) return [{ base }];
        const own = keptAt.get(`${edit.section}.${slot.base}`);
        return own ? [{ ref: own.ref }] : [];
      });
      moved.push({ ...edit, order });
    } else {
      moved.push(edit);
    }
  }
  for (const [path, value] of bulletLists) {
    moved.push({ kind: 'set', path, value });
  }

  const carried = ResumeEditsSchema.parse([...moved, ...kept]);
  applyPresentation(after, carried);

  const shownAfter = unordered(after, carried);
  const formats = presentation.formats?.flatMap((format) => {
    const path = move(format.path);
    if (path === undefined) return [];
    // One bullet's emphasis belongs to its sentence, not to its position.
    if (/^experience\.\d+\.bullets\.\d+$/.test(format.path)) {
      const was = readAtPath(shownBefore, format.path);
      const is = readAtPath(shownAfter, path);
      if (typeof was !== 'string' || typeof is !== 'string') return [];
      if (plain(was) !== plain(is)) return [];
    }
    return [{ ...format, path }];
  });

  return { ...presentation, edits: carried, ...(formats && { formats }) };
}
