import { Allow, parse } from 'partial-json';

/*
 * The tailored résumé as far as the writer has streamed it (#139).
 *
 * The writer streams its structured output — the `TailoredResume` JSON — as it
 * is generated. `partial-json` reads the largest valid object out of an
 * unfinished document. Strings are NOT allowed to be partial: a field appears
 * only once its closing quote has arrived, so a half-written word is never on
 * screen and nothing raw ever is.
 */

export interface StreamedRole {
  title: string;
  company: string;
  start?: string;
  end?: string;
  bullets: string[];
}

export interface StreamedResume {
  name?: string;
  summary?: string;
  experience: StreamedRole[];
  skills: { category: string; items: string[] }[];
  education: { degree: string; school: string }[];
}

export const EMPTY_STREAMED: StreamedResume = {
  experience: [],
  skills: [],
  education: [],
};

/** Complete strings only; objects and arrays may still be open. */
const READABLE = Allow.ALL & ~Allow.STR;

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value : undefined;

const texts = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v) => text(v)) : [];

const records = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value)
    ? value.filter(
        (v): v is Record<string, unknown> => typeof v === 'object' && !!v,
      )
    : [];

/**
 * What can be read so far. A role shows once its title and company are both
 * complete; a skill group once it has a category; an education entry once it
 * names both degree and school. `previous` is returned when the text cannot be
 * read at all yet, so the screen never steps backwards.
 */
export function streamedResume(
  streamed: string,
  previous: StreamedResume = EMPTY_STREAMED,
): StreamedResume {
  let doc: unknown;
  try {
    doc = parse(streamed, READABLE);
  } catch {
    return previous;
  }
  const resume =
    typeof doc === 'object' && doc && 'resume_object' in doc
      ? (doc as { resume_object: unknown }).resume_object
      : undefined;
  if (typeof resume !== 'object' || !resume) return previous;
  const r = resume as Record<string, unknown>;

  return {
    name: text(r['name']),
    summary: text(r['summary']),
    experience: records(r['experience']).flatMap((e) => {
      const title = text(e['title']);
      const company = text(e['company']);
      if (!title || !company) return [];
      return [
        {
          title,
          company,
          start: text(e['start']),
          end: text(e['end']),
          bullets: texts(e['bullets']),
        },
      ];
    }),
    skills: records(r['skills']).flatMap((s) => {
      const category = text(s['category']);
      return category ? [{ category, items: texts(s['items']) }] : [];
    }),
    education: records(r['education']).flatMap((e) => {
      const degree = text(e['degree']);
      const school = text(e['school']);
      return degree && school ? [{ degree, school }] : [];
    }),
  };
}

/** How many readable parts there are — what the building scene counts up to. */
export const partsOf = (r: StreamedResume): number =>
  (r.summary ? 1 : 0) +
  r.experience.reduce((n, e) => n + 1 + e.bullets.length, 0) +
  r.skills.length +
  r.education.length;

/**
 * The résumé cut to its first `n` parts, in reading order — summary, each role
 * then its bullets, the skill groups, the education. How the finished résumé is
 * assembled in view when the stream did not carry it: the real words, revealed
 * in the order a reader meets them.
 */
export function firstParts(r: StreamedResume, n: number): StreamedResume {
  let left = n;
  const take = () => left-- > 0;
  const summary = r.summary && take() ? r.summary : undefined;
  const experience: StreamedRole[] = [];
  for (const role of r.experience) {
    if (!take()) break;
    const bullets: string[] = [];
    for (const bullet of role.bullets) {
      if (!take()) break;
      bullets.push(bullet);
    }
    experience.push({ ...role, bullets });
  }
  const skills = r.skills.filter(() => take());
  const education = r.education.filter(() => take());
  return { name: r.name, summary, experience, skills, education };
}
