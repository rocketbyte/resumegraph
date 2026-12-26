import type { JobSpec } from './job.js';
import type { ResumeObject } from '@resumekit/schema';
import { isPresentDate } from '@resumekit/schema';
import { normalizeEmployer } from './merge.js';
import type { TailoredResume } from './tailoring.js';

/*
 * What the writer is held to, checked in code rather than asked of a model.
 *
 * The honesty checks (figures, employers) are repaired: a claim the candidate
 * never made must not reach the resume or the career record behind it. A role
 * left out and a first-person word are sent back too, but never fail a run. The
 * other style checks (jargon, summary length, keyword coverage) are only
 * MEASURED — a repair is a full writer call, and a slightly long summary is not
 * worth one. See `expert-resume-writer`.
 *
 * Nothing here returns resume text: violations are locations, signals are
 * counts. Both may be sent back to a model or recorded on a span.
 */

// ---------------------------------------------------------------------------
// Bullet budget
// ---------------------------------------------------------------------------

/**
 * The most bullets a role may carry, by its position in the reverse-chronological
 * list and how long ago it ended. Maximums, not targets — the knowledge-base rule
 * the writer reads is rendered from these same numbers.
 */
export const BULLET_BUDGET = {
  mostRecent: 6,
  second: 5,
  recent: 4,
  older: 2,
  /** A role that ended more than this many years ago counts as older. */
  olderAfterYears: 10,
} as const;

/** Months since the epoch for `YYYY-MM` / `YYYY`, or null when unreadable. */
function monthIndex(value: string): number | null {
  const m = /^(\d{4})(?:-(\d{2}))?/.exec(value.trim());
  if (!m) return null;
  return Number(m[1]) * 12 + (m[2] ? Number(m[2]) - 1 : 0);
}

/** The bullet budget for the role at `index`, ending at `end`. */
export function bulletBudget(
  index: number,
  end: string,
  now: Date = new Date(),
): number {
  if (index === 0) return BULLET_BUDGET.mostRecent;
  const ended = isPresentDate(end) ? null : monthIndex(end);
  const nowMonth = now.getFullYear() * 12 + now.getMonth();
  if (ended !== null && nowMonth - ended > BULLET_BUDGET.olderAfterYears * 12) {
    return BULLET_BUDGET.older;
  }
  return index === 1 ? BULLET_BUDGET.second : BULLET_BUDGET.recent;
}

/** Whether `text` holds one of the keywords as words of their own. */
function mentionsAny(text: string, keywords: readonly string[]): boolean {
  return keywords.some((keyword) => {
    const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return (
      escaped !== '' &&
      new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu').test(
        text,
      )
    );
  });
}

/**
 * Open every role with a bullet that proves a must-have, when it has one.
 *
 * The writer is told to, and often opens with the general duty instead. Which
 * bullet names a requirement is not a matter of judgement, so the order is
 * settled here: the first bullet that does moves up, the rest keep their order
 * and placements are re-indexed. A role whose first bullet already does, or
 * that proves none, is left as written.
 */
export function leadWithProof(
  tailored: TailoredResume,
  jobSpec: Pick<JobSpec, 'requirements'>,
): TailoredResume {
  const keywords = jobSpec.requirements
    .filter((r) => r.priority === 'must_have')
    .flatMap((r) => r.keywords);
  /** For each role that changes, the bullet that moved to the front. */
  const moved = new Map<number, number>();
  const experience = tailored.resume_object.experience.map((entry, e) => {
    const lead = entry.bullets.findIndex((b) => mentionsAny(b, keywords));
    if (lead <= 0) return entry;
    moved.set(e, lead);
    return {
      ...entry,
      bullets: [
        entry.bullets[lead],
        ...entry.bullets.filter((_, b) => b !== lead),
      ],
    };
  });
  if (moved.size === 0) return tailored;
  return {
    ...tailored,
    resume_object: { ...tailored.resume_object, experience },
    answer_placements: tailored.answer_placements.map((p) => {
      const lead = moved.get(p.entry_index);
      const at = p.bullet_index;
      if (lead === undefined || at === undefined || at > lead) return p;
      return { ...p, bullet_index: at === lead ? 0 : at + 1 };
    }),
  };
}

/** "2018-09" and "09/2018": the month is no figure. */
const MONTHS = /\b(?:19|20)\d{2}[-/.]\d{1,2}\b|\b\d{1,2}[-/.](?:19|20)\d{2}\b/g;

/** A summary has room for the strongest proofs, not for every requirement. */
const PROOFS_IN_SUMMARY = 2;

/**
 * What a draft leaves out although it has the room: roles below their bullet
 * limit while a figure of the resume is missing, and proven must-haves when the
 * summary names too few. Positions and ids only.
 */
export function roomForMore(
  resume: Pick<ResumeObject, 'summary' | 'experience'>,
  resumeText: string,
  proven: readonly { id: string; keywords: readonly string[] }[],
  now: Date = new Date(),
): { roles: number[]; unproven: string[] } {
  // From the first job on: a phone number above it is not a lost figure.
  const starts = resume.experience
    .map((role) => resumeText.indexOf(role.company))
    .filter((at) => at >= 0);
  const written = new Set(
    figuresIn(
      [resume.summary, ...resume.experience.flatMap((r) => r.bullets)].join(
        '\n',
      ),
    ),
  );
  const lost =
    starts.length > 0 &&
    figuresIn(resumeText.slice(Math.min(...starts)).replace(MONTHS, ' ')).some(
      (f) => !written.has(f),
    );
  const unnamed = proven.filter(
    (r) => !mentionsAny(resume.summary, r.keywords),
  );
  const named = proven.length - unnamed.length;
  return {
    roles: lost
      ? resume.experience.flatMap((role, e) =>
          role.bullets.length < bulletBudget(e, role.end, now) ? [e] : [],
        )
      : [],
    unproven:
      named < Math.min(PROOFS_IN_SUMMARY, proven.length)
        ? unnamed.map((r) => r.id)
        : [],
  };
}

/** A text's words with a space on each side, to look for whole phrases in. */
const plain = (text: string) => ` ${words(text).join(' ')} `;

/**
 * The recorded roles that the resume being rewritten states itself. "Engineer"
 * inside "Senior Engineer" states only the second.
 */
function rolesStated(resumeText: string, grounding: ResumeObject) {
  const text = plain(resumeText);
  const titles = grounding.experience.map((role) => plain(role.title));
  return grounding.experience.filter((role) => {
    const title = plain(role.title);
    const alone = titles
      .filter((other) => other !== title && other.includes(title))
      .reduce((rest, longer) => rest.replaceAll(longer, '  '), text);
    return text.includes(plain(role.company)) && alone.includes(title);
  });
}

/** One side may state only the year: "2019" and "2019-01" are the same start. */
const sameStart = (a: string, b: string) => {
  const stated = Math.min(a.length, b.length);
  return a.slice(0, stated) === b.slice(0, stated);
};

type Role = ResumeObject['experience'][number];

const sameEmployer = (a: Role, b: Role) =>
  normalizeEmployer(a.company) === normalizeEmployer(b.company);

const sameJob = (a: Role, b: Role) =>
  sameStart(a.start, b.start) && sameEmployer(a, b);

/** A role whose employer is its own title again gets the employer back. */
function withEmployer<R extends Role>(role: R, stated: readonly Role[]): R {
  if (plain(role.company) !== plain(role.title)) return role;
  const same = stated.filter(
    (s) =>
      plain(s.title) === plain(role.title) && sameStart(s.start, role.start),
  );
  return same.length === 1 ? { ...role, company: same[0].company } : role;
}

/**
 * Give every role the title the resume states, however the writer spelled it.
 * A longer title the resume states too is kept: the record may only know the
 * one before the promotion.
 */
export function keepTitles<R extends Pick<ResumeObject, 'experience'>>(
  resume: R,
  resumeText: string,
  grounding: ResumeObject,
): R {
  const stated = rolesStated(resumeText, grounding);
  const text = plain(resumeText);
  return {
    ...resume,
    experience: resume.experience.map((draft) => {
      const role = withEmployer(draft, stated);
      const same = stated.filter((s) => sameJob(s, role));
      if (same.length !== 1) return role;
      const written = plain(role.title);
      const title = plain(same[0].title);
      // Not when the shorter one also stands alone: the longer is a headline.
      const fuller =
        written.includes(title) &&
        text.includes(written) &&
        !text.replaceAll(written, '  ').includes(title);
      return fuller ? role : { ...role, title: same[0].title };
    }),
  };
}

/**
 * Open the headline with the title the candidate holds, not the posting's.
 *
 * A model asked to aim a resume at "Lead Data Engineer" writes that at the top
 * of it, whatever the rule says, and it reads as a claim. Only a headline that
 * OPENS with a title nobody held changes: "moving into customer education" says
 * where the candidate is going, and stays.
 */
export function ownHeadline<
  R extends Pick<ResumeObject, 'headline' | 'experience'>,
>(resume: R, jobTitle: string): R {
  const headline = resume.headline?.trim() ?? '';
  const wanted = jobTitle.trim();
  const held = resume.experience[0]?.title;
  const opensWith = (title: string) =>
    title !== '' &&
    headline.toLowerCase().startsWith(title.toLowerCase()) &&
    !/^[\p{L}\p{N}]/u.test(headline.slice(title.length));
  const same = (title: string) => words(title).join() === words(wanted).join();
  if (
    !held ||
    !opensWith(wanted) ||
    // "Software Engineer II" opens with a posting's "Software Engineer" too.
    resume.experience.some((r) => same(r.title) || opensWith(r.title.trim()))
  ) {
    return resume;
  }
  // "Lead Data Engineer candidate | Airflow": the leftover word is no strength.
  const rest = headline
    .slice(wanted.length)
    .trim()
    .replace(/^[\p{L}\p{N}][^|]*\|/u, '');
  const after = rest.replace(/^[^\p{L}\p{N}]+/u, '');
  return {
    ...resume,
    headline: after.toLowerCase().startsWith(held.toLowerCase())
      ? after
      : [held, after].filter(Boolean).join(' | '),
  };
}

/**
 * How many roles of the resume the rewrite left out. A role only the career
 * record holds does not count: this resume never had it.
 */
export function rolesLeftOut(
  resume: Pick<ResumeObject, 'experience'>,
  resumeText: string,
  grounding: ResumeObject,
): number {
  // The record's month may differ from the one this resume gives the same job.
  const kept = (s: Role) => (role: Role) =>
    sameJob(s, role) ||
    (sameEmployer(s, role) &&
      plain(s.title) === plain(role.title) &&
      s.start.slice(0, 4) === role.start.slice(0, 4));
  return rolesStated(resumeText, grounding).filter(
    (s) => !resume.experience.some(kept(s)),
  ).length;
}

/**
 * Trim every role to its budget.
 *
 * Keeps a role's FIRST bullets — the writer is told to put the most relevant
 * first — and every bullet an answer placement points at, since that bullet is
 * the candidate's own answer and what the career record later harvests. Order
 * is preserved and placements are re-indexed. Roles are never removed.
 */
export function enforceBulletBudget(
  tailored: TailoredResume,
  now: Date = new Date(),
): { tailored: TailoredResume; trimmed: number } {
  let trimmed = 0;
  const remap = new Map<string, number>();

  const experience = tailored.resume_object.experience.map((entry, e) => {
    const max = bulletBudget(e, entry.end, now);
    if (entry.bullets.length <= max) return entry;

    const placed = new Set(
      tailored.answer_placements
        .filter((p) => p.entry_index === e && p.bullet_index !== undefined)
        .map((p) => p.bullet_index as number),
    );
    let room = Math.max(0, max - placed.size);
    const kept: string[] = [];
    entry.bullets.forEach((bullet, b) => {
      const keep = placed.has(b) || (room > 0 && (room--, true));
      if (keep) {
        remap.set(`${e}:${b}`, kept.length);
        kept.push(bullet);
      }
    });
    trimmed += entry.bullets.length - kept.length;
    return { ...entry, bullets: kept };
  });

  if (trimmed === 0) return { tailored, trimmed };

  const answer_placements = tailored.answer_placements.map((p) => {
    if (p.bullet_index === undefined) return p;
    const next = remap.get(`${p.entry_index}:${p.bullet_index}`);
    return next === undefined ? p : { ...p, bullet_index: next };
  });

  return {
    tailored: {
      ...tailored,
      resume_object: { ...tailored.resume_object, experience },
      answer_placements,
    },
    trimmed,
  };
}

// ---------------------------------------------------------------------------
// Figures: every number the resume states must come from the candidate
// ---------------------------------------------------------------------------

const NUMBER_WORDS: Record<string, string> = {
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  thirteen: '13',
  fourteen: '14',
  fifteen: '15',
  sixteen: '16',
  seventeen: '17',
  eighteen: '18',
  nineteen: '19',
  twenty: '20',
  dozen: '12',
  hundred: '100',
};

/**
 * Spelled-out numbers and units, rewritten to the form figures are compared in.
 * "One" is a figure only when it measures something: "one of the duties" and
 * "rank each one" count nothing, and no rewording would get them accepted.
 */
function normalizeText(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/(\d),(?=\d{3}\b)/g, '$1')
      // "One of the duties" counts nothing.
      .replace(/\bone of\b/g, 'of')
      .replace(
        /\b(one(?=[\s-]+(?:hundred|thousand|million|billion|per ?cent|years?|months?|weeks?|days?|hours?)\b)|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|dozen|hundred)\b/g,
        (w) => NUMBER_WORDS[w] ?? w,
      )
      .replace(/(\d)\s*(?:percent|per cent)\b/g, '$1%')
      .replace(/(\d)\s*(?:times)\b/g, '$1x')
      .replace(/(\d)\s*(?:thousand)\b/g, '$1k')
      .replace(/(\d)\s*(?:million|mm)\b/g, '$1m')
      .replace(/(\d)\s*(?:billion|bn)\b/g, '$1b')
  );
}

/*
 * A number that stands on its own. Digits inside a name — K8s, S3, EC2, p99,
 * 2FA, 3D — are part of a word, not a claim, so a letter on either side
 * excludes them.
 */
const FIGURE = /(?<![a-z\d.])(\d+(?:\.\d+)?)\s*(%|x\b|k\b|m\b|b\b)?(?![a-z])/g;

/** A figure's comparable form: `pct:40`, `x:2.5`, or a plain magnitude. */
export function figuresIn(text: string): string[] {
  const out: string[] = [];
  for (const match of normalizeText(text).matchAll(FIGURE)) {
    const value = Number(match[1]);
    const unit = match[2];
    // Four-digit years are dates, not claims — and dates are checked elsewhere.
    if (!unit && /^(19|20)\d{2}$/.test(match[1])) continue;
    if (unit === '%') out.push(`pct:${value}`);
    else if (unit === 'x') out.push(`x:${value}`);
    else {
      const scale =
        unit === 'k' ? 1e3 : unit === 'm' ? 1e6 : unit === 'b' ? 1e9 : 1;
      out.push(`n:${Math.round(value * scale * 100) / 100}`);
    }
  }
  return out;
}

type Place = readonly [where: string, text: string];

/** Places whose figures appear in none of `sources` (nor in `allowed`). */
export function unsourcedFiguresIn(
  places: readonly Place[],
  sources: readonly string[],
  allowed: readonly string[] = [],
): string[] {
  const known = new Set([...sources.flatMap(figuresIn), ...allowed]);
  return places
    .filter(([, text]) => figuresIn(text).some((f) => !known.has(f)))
    .map(([where]) => where);
}

/**
 * The years of experience the dates themselves support.
 *
 * "8 years of experience" is never written in a resume — it is read off the
 * dates — so without this the figure check would reject the one number the
 * summary rule asks for. Derived from the entries' start dates, which the date
 * check has already tied to the resume; the whole span and one less ("over 7
 * years") are accepted, never more.
 */
export function careerYears(
  experience: Pick<ResumeObject, 'experience'>['experience'],
  now: Date = new Date(),
): string[] {
  const starts = experience
    .map((entry) => monthIndex(entry.start))
    .filter((m): m is number => m !== null);
  if (starts.length === 0) return [];
  const months = now.getFullYear() * 12 + now.getMonth() - Math.min(...starts);
  const years = Math.floor(months / 12);
  return years > 0 ? [`n:${years}`, `n:${years - 1}`] : [];
}

/**
 * Where the writer stated a figure that none of `sources` state.
 *
 * Sources are the resume text, the candidate's answers and the posting's
 * keywords — the last so a standard's name (`SOC 2`, `ISO 27001`) is not read
 * as a claim. The posting's prose is NOT a source: "5+ years" in a posting is
 * the employer's wish, not the candidate's history.
 */
export function unsourcedFigures(
  resume: Pick<ResumeObject, 'summary' | 'headline' | 'experience'>,
  sources: readonly string[],
  now: Date = new Date(),
): string[] {
  const places: Place[] = [
    ['summary', resume.summary],
    ...(resume.headline ? [['headline', resume.headline] as const] : []),
    ...resume.experience.flatMap((entry, e) =>
      entry.bullets.map(
        (bullet, b) => [`experience[${e}].bullets[${b}]`, bullet] as const,
      ),
    ),
  ];
  const years = careerYears(resume.experience, now);
  // "In two companies" is read off the entries, as the years are.
  const employers = new Set(
    resume.experience.map((entry) => normalizeEmployer(entry.company)),
  ).size;
  return [
    ...unsourcedFiguresIn(places.slice(0, 1), sources, [
      ...years,
      `n:${employers}`,
    ]),
    ...unsourcedFiguresIn(places.slice(1), sources, years),
  ];
}

// ---------------------------------------------------------------------------
// Employers, titles, dates, certifications, schools: never one not stated
// ---------------------------------------------------------------------------

const alnum = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Experience entries whose employer is in neither the resume text nor the record. */
export function unknownEmployers(
  resume: Pick<ResumeObject, 'experience'>,
  resumeText: string,
  grounding?: Pick<ResumeObject, 'experience'>,
): string[] {
  const source = alnum(resumeText);
  const recorded = new Set(
    (grounding?.experience ?? []).map((entry) => alnum(entry.company)),
  );
  return resume.experience
    .map((entry, e) => ({
      key: alnum(entry.company),
      where: `experience[${e}]`,
    }))
    .filter(
      ({ key }) =>
        key.length > 0 && !source.includes(key) && !recorded.has(key),
    )
    .map(({ where }) => where);
}

/** Abbreviations a resume and its rewrite may spell differently. */
const ABBREVIATIONS: Record<string, string> = {
  sr: 'senior',
  jr: 'junior',
  mgr: 'manager',
  eng: 'engineer',
  engr: 'engineer',
  dev: 'developer',
  asst: 'assistant',
  assoc: 'associate',
  dir: 'director',
  mgmt: 'management',
  admin: 'administrator',
  univ: 'university',
  intl: 'international',
  // Common technology aliases, so a skill spelled the other way is not dropped.
  k8s: 'kubernetes',
  golang: 'go',
  postgresql: 'postgres',
  javascript: 'js',
  typescript: 'ts',
  nodejs: 'node',
  reactjs: 'react',
  gcp: 'google',
  aws: 'amazon',
  ml: 'machine',
};
const STOPWORDS = new Set([
  'of',
  'the',
  'and',
  'in',
  'at',
  'for',
  'a',
  'an',
  'to',
  'on',
]);

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .map((w) => ABBREVIATIONS[w] ?? w)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

/** Whether at least `ratio` of `phrase`'s words appear in `vocabulary`. */
function stated(
  phrase: string,
  vocabulary: ReadonlySet<string>,
  ratio: number,
) {
  const ws = words(phrase);
  if (ws.length === 0) return true;
  return ws.filter((w) => vocabulary.has(w)).length / ws.length >= ratio;
}

export interface ClaimSources {
  resumeText: string;
  /** The candidate's answers, verbatim. */
  answers: readonly string[];
  /** The structured record, when the run has one. */
  grounding?: ResumeObject;
  /** The posting's keywords: names of standards, never evidence of experience. */
  keywords?: readonly string[];
}

export interface UnsupportedClaims {
  figures: string[];
  employers: string[];
  titles: string[];
  dates: string[];
  certifications: string[];
  schools: string[];
}

function groundingText(grounding: ResumeObject | undefined): string {
  if (!grounding) return '';
  return [
    ...grounding.experience.flatMap((e) => [
      e.company,
      e.title,
      e.start,
      e.end,
    ]),
    ...grounding.education.flatMap((e) => [
      e.school,
      e.degree ?? '',
      e.start ?? '',
      e.end ?? '',
    ]),
    ...grounding.certifications,
  ].join('\n');
}

/**
 * Every fact the writer may not invent, checked against what the candidate
 * stated. Returns locations only.
 *
 * Titles must use the resume's own words (abbreviations aside) — a "Senior"
 * nobody held is a promotion the candidate did not get. Dates must use years
 * the resume states. Certifications and schools are checked by their words,
 * leniently (most, not all), because they are legitimately abbreviated; a
 * certification the posting asked for and the candidate never mentioned shares
 * almost none.
 */
export function unsupportedClaims(
  resume: Pick<
    ResumeObject,
    'summary' | 'headline' | 'experience' | 'education' | 'certifications'
  >,
  sources: ClaimSources,
  now: Date = new Date(),
): UnsupportedClaims {
  const said = [sources.resumeText, groundingText(sources.grounding)].join(
    '\n',
  );
  const vocabulary = new Set(words([said, ...sources.answers].join('\n')));
  const years = new Set(said.match(/\b(19|20)\d{2}\b/g) ?? []);
  const yearOf = (d: string | undefined) => d && /^(\d{4})/.exec(d)?.[1];

  return {
    figures: unsourcedFigures(
      resume,
      [said, ...sources.answers, ...(sources.keywords ?? [])],
      now,
    ),
    employers: unknownEmployers(resume, said, sources.grounding),
    titles: resume.experience
      .map((e, i) => [`experience[${i}].title`, e.title] as const)
      .filter(([, title]) => !stated(title, vocabulary, 1))
      .map(([where]) => where),
    dates: resume.experience
      .map((e, i) => [`experience[${i}]`, [e.start, e.end]] as const)
      .filter(([, dates]) =>
        dates.some((d) => {
          const y = yearOf(d);
          return y !== undefined && y !== '' && !years.has(y as string);
        }),
      )
      .map(([where]) => `${where}.dates`),
    certifications: resume.certifications
      .map((c, i) => [`certifications[${i}]`, c] as const)
      .filter(([, cert]) => !stated(cert, vocabulary, 0.6))
      .map(([where]) => where),
    schools: resume.education
      .map((e, i) => [`education[${i}]`, e.school] as const)
      .filter(([, school]) => !stated(school, vocabulary, 0.6))
      .map(([where]) => where),
  };
}

/**
 * Drop skills the candidate never mentioned.
 *
 * Done in code rather than sent back: a skill word the resume and the answers
 * never use is the classic keyword stuffing, and removing it costs nothing,
 * where a repair costs a writer call. Lenient on purpose — any of an item's
 * words counts, so "Amazon Web Services (AWS)" survives a resume that says
 * "AWS". The posting's keywords are NOT a source here; they are what stuffing
 * copies from.
 */
export function groundSkills<
  R extends Pick<ResumeObject, 'skills' | 'experience'>,
>(
  resume: R,
  sources: Pick<ClaimSources, 'resumeText' | 'answers' | 'grounding'>,
): { resume: R; dropped: number } {
  const vocabulary = new Set(
    words(
      [
        sources.resumeText,
        groundingText(sources.grounding),
        ...(sources.grounding?.skills.flatMap((g) => g.items) ?? []),
        ...sources.answers,
      ].join('\n'),
    ),
  );
  const keep = (item: string) => stated(item, vocabulary, Number.MIN_VALUE);
  let dropped = 0;
  const count = (items: string[]) => {
    const kept = items.filter(keep);
    dropped += items.length - kept.length;
    return kept;
  };
  const skills = resume.skills
    .map((group) => ({ ...group, items: count(group.items) }))
    .filter((group) => group.items.length > 0);
  const experience = resume.experience.map((entry) => ({
    ...entry,
    tech: count(entry.tech ?? []),
  }));
  return dropped === 0
    ? { resume, dropped }
    : { resume: { ...resume, skills, experience }, dropped };
}

/** A skill as it is compared: case and spacing do not make another one. */
const skillKey = (text: string) =>
  text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * List each skill once, and a certification only under certifications.
 *
 * Only the whole name or its short form in brackets counts as the
 * certification: "CPA" repeats "Certified Public Accountant (CPA)", and
 * "Python" does not repeat a certificate in Python.
 */
export function tidySkills<
  R extends Pick<ResumeObject, 'skills' | 'certifications'>,
>(resume: R): R {
  const listed = new Set(
    resume.certifications.flatMap((name) => [
      skillKey(name),
      ...[...name.matchAll(/\(([^)]+)\)/g)].map((m) => skillKey(m[1])),
    ]),
  );
  const skills = resume.skills
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const key = skillKey(item);
        return !listed.has(key) && listed.add(key);
      }),
    }))
    .filter((group) => group.items.length > 0);
  return { ...resume, skills };
}

/*
 * A closing clause about the candidate's boss: "…; the controller reviews them".
 * Only a job title counts: "approved by the FDA" is a result.
 */
const BOSS = String.raw`(?:the|a|my|their)\s+(?:[\p{L}-]+\s+)?(?:controller|manager|supervisor|director|head|lead|senior|boss|partner|principal)`;
const OVERSIGHT = new RegExp(
  String.raw`\s*[;,]\s*(?:(?:and|but|while|which)\s+)?(?:${BOSS}\s+(?:reviews?|checks?|approves?|handles?)\s+(?:it|them|their(?:\s+\p{L}+)?)|(?:reviewed|checked)\s+by\s+${BOSS})(?=\.|$)`,
  'giu',
);

/** The resume says what the candidate did, not who looked at it afterwards. */
export function dropOversight<
  R extends Pick<ResumeObject, 'summary' | 'experience'>,
>(resume: R): R {
  const drop = (text: string) => text.replace(OVERSIGHT, '');
  return {
    ...resume,
    summary: drop(resume.summary),
    experience: resume.experience.map((role) => ({
      ...role,
      bullets: role.bullets.map(drop),
    })),
  };
}

/**
 * Drop the location of a role when it is only the candidate's own.
 *
 * Most resumes name one city, beside the contact details, and a writer fills in
 * every job with it. Where somebody lives is not where an employer is, so a
 * role keeps that city only if the resume names it somewhere else as well, or
 * names it only after the first employer: then it is a job's place, and it is
 * the contact that borrowed it.
 */
export function groundLocations<
  R extends Pick<ResumeObject, 'contact' | 'experience'>,
>(resume: R, resumeText: string): R {
  const city = (location = '') => words(location.split(',')[0]).join(' ');
  const home = city(resume.contact.location);
  // Doubled spaces, so that neighbouring mentions do not share one.
  const spaced = (text: string) => ` ${words(text).join('  ')} `;
  const text = spaced(resumeText);
  const mentions = text.split(spaced(home)).length - 1;
  const jobs = resume.experience
    .map((role) => text.indexOf(spaced(role.company)))
    .filter((at) => at >= 0);
  const besideAJob = text.indexOf(spaced(home)) > Math.min(...jobs);
  if (!home || mentions > 1 || besideAJob) return resume;
  return {
    ...resume,
    experience: resume.experience.map((role) => {
      if (city(role.location) !== home) return role;
      const placeless = { ...role };
      delete placeless.location;
      return placeless;
    }),
  };
}

// ---------------------------------------------------------------------------
// Style signals — measured, never repaired
// ---------------------------------------------------------------------------

/**
 * Phrases that read as inflated or machine-written. Rendered into the
 * knowledge base the writer reads, and counted on its output.
 */
export const JARGON_PHRASES = [
  'leveraged',
  'leveraging',
  'spearheaded',
  'utilized',
  'synergy',
  'synergies',
  'cutting-edge',
  'best-in-class',
  'world-class',
  'results-driven',
  'detail-oriented',
  'proven track record',
  'passionate about',
  'dynamic',
  'seamless',
  'robust',
  'holistic',
  'go-getter',
  'think outside the box',
  'delve',
] as const;

/*
 * The writer is sent back for one of these, so what only looks like one is left
 * out: a numeral, which follows a name or a noun that takes one ("Algebra I",
 * "Phase I", "tipo I"), "I/O", the state of Maine, a coal mine, "Our Lady of
 * Lourdes". A missed "I" is a blemish; a false one asks to change a true fact.
 */
const NUMERAL = String.raw`(?:\p{Lu}[\p{L}\p{N}]*|phase|type|level|class|grade|stage|tier|part|fase|tipo|nivel|clase|grado|parte)\s`;
const FIRST_PERSON = new RegExp(
  [
    String.raw`(?<!(?<![\p{L}\p{N}])${NUMERAL})\bI(?:['’]|\s+(?!(?:and|or|to|y|e|o)\b)\p{Ll})`,
    String.raw`(?<=^|[.!?]\s+)(?:My|We|Our)\b(?!\s+\p{Lu})`,
    String.raw`\b(?:me|my|we|our)\b`,
    String.raw`\bof mine(?=\s*(?:[^\w\s]|$))`,
    // The resume speaking about its owner, from outside.
    String.raw`\bby the candidate\b`,
    // "Word is not yet demonstrated in the resume", "Terraform to be added".
    String.raw`\b(?:not yet|(?:in|on) the resume|to be added)\b`,
    String.raw`(?<=^|[.!?]\s+)(?:Has|Have) not\b`,
  ].join('|'),
  'gmu',
);

export interface QualitySignals {
  /** Share of must-have keywords present anywhere in the resume, 0–100. */
  must_have_keyword_coverage: number;
  jargon_phrases: number;
  first_person: number;
  summary_words: number;
  /**
   * Of the roles that prove a must-have somewhere, the share whose FIRST
   * bullet does, 0–100. How well the writer ordered by relevance.
   */
  lead_bullet_relevance: number;
}

/** Counts that describe how the resume reads. No text leaves this function. */
export function qualitySignals(
  resume: Pick<
    ResumeObject,
    'summary' | 'headline' | 'skills' | 'experience' | 'certifications'
  >,
  jobSpec: Pick<JobSpec, 'requirements'>,
): QualitySignals {
  const prose = [
    resume.summary,
    ...resume.experience.flatMap((entry) => entry.bullets),
  ].join('\n');
  const everything = [
    resume.headline ?? '',
    prose,
    ...resume.skills.flatMap((group) => group.items),
    ...resume.certifications,
    ...resume.experience.flatMap((entry) => entry.tech ?? []),
  ]
    .join('\n')
    .toLowerCase();

  const keywords = jobSpec.requirements
    .filter((r) => r.priority === 'must_have')
    .flatMap((r) => r.keywords)
    .map((k) => k.toLowerCase().trim())
    .filter(Boolean);
  const found = keywords.filter((k) => everything.includes(k)).length;

  const mentions = (text: string) => {
    const t = text.toLowerCase();
    return keywords.some((k) => t.includes(k));
  };
  const eligible = resume.experience.filter((entry) =>
    entry.bullets.some(mentions),
  );
  const led = eligible.filter((entry) => mentions(entry.bullets[0])).length;

  const lower = prose.toLowerCase();
  return {
    must_have_keyword_coverage:
      keywords.length === 0 ? 100 : Math.round((found / keywords.length) * 100),
    jargon_phrases: JARGON_PHRASES.reduce(
      (n, phrase) => n + (lower.split(phrase).length - 1),
      0,
    ),
    first_person: (prose.match(FIRST_PERSON) ?? []).length,
    summary_words: resume.summary.trim().split(/\s+/).filter(Boolean).length,
    lead_bullet_relevance:
      eligible.length === 0 ? 100 : Math.round((led / eligible.length) * 100),
  };
}
