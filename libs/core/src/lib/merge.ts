import { z } from 'zod';
import {
  ResumeObjectSchema,
  type Experience,
  type ResumeObject,
} from '@resumekit/schema';

/**
 * Folding a resume into the career record (`profile-ingestion`, #41).
 *
 * Every previous model call in this product WRITES something — requirements,
 * questions, a resume, a letter — and grounding is enforced by the prompt plus a
 * schema that shapes the output. Merging is different in kind: there is no new
 * information to produce, because the answer is entirely determined by the two
 * inputs. Asking a model to "merge these resumes" is asking it to re-emit text it
 * was given, which is the most reliable way to get text it was not: a bullet
 * lightly rephrased toward the other source's wording, or two roles smoothed into
 * one. No output schema would catch that, because a rephrased bullet is a valid
 * string.
 *
 * So the merge is built so that producing prose is **not an available move**. The
 * model's output vocabulary is identifiers drawn from its own input; the plan is
 * applied by pure functions here, which copy strings and compose none. The
 * guarantee is a type, not a prompt — and `merge.spec.ts` asserts it over
 * arbitrary inputs.
 */

/* ------------------------------------------------------------------ *
 * Addressing
 * ------------------------------------------------------------------ */

/**
 * How an entry is addressed inside one side of a merge.
 *
 * Positional and **scoped to a single merge**: `experience.0`, `experience.0.bullets.2`.
 * These identifiers never leave the merge — they are minted when a plan is
 * prepared and resolved when it is applied, both against the same pair of
 * snapshots — so they are not the durable, reorder-safe identity that
 * `document-composition` (#37) introduces, and they must not be stored.
 */
const ENTRY_REF = /^experience\.\d+$/;
const BULLET_REF = /^experience\.\d+\.bullets\.\d+$/;

export const EntryRefSchema = z
  .string()
  .regex(ENTRY_REF, 'Expected an entry reference such as "experience.0".');
export const BulletRefSchema = z
  .string()
  .regex(
    BULLET_REF,
    'Expected a bullet reference such as "experience.0.bullets.2".',
  );

export const entryRef = (index: number): string => `experience.${index}`;
export const bulletRef = (entry: number, bullet: number): string =>
  `experience.${entry}.bullets.${bullet}`;

/* ------------------------------------------------------------------ *
 * The plan
 * ------------------------------------------------------------------ */

/**
 * What to do with one incoming entry: keep it as a new role, or recognise it as
 * one the record already holds.
 *
 * Note what is absent: there is **no string field anywhere in this shape**. That
 * absence is the entire guarantee. A field for prose here — a "merged title", a
 * "combined bullet" — would reopen exactly the hole this design closes.
 */
export const EntryDecisionSchema = z.object({
  incoming: EntryRefSchema.describe(
    'The incoming entry this decision is about, e.g. "experience.1".',
  ),
  same_as: EntryRefSchema.optional().describe(
    'The EXISTING entry that is the same role, e.g. "experience.0". Omit when ' +
      'the incoming entry is a role the record does not already hold.',
  ),
});
export type EntryDecision = z.infer<typeof EntryDecisionSchema>;

/** Whether an incoming bullet says something the record already says. */
export const BulletDecisionSchema = z.object({
  incoming: BulletRefSchema.describe(
    'The incoming bullet this decision is about, e.g. "experience.1.bullets.0".',
  ),
  duplicate_of: BulletRefSchema.optional().describe(
    'The EXISTING bullet that already says this. Omit when the incoming bullet ' +
      'adds something the record does not already state.',
  ),
});
export type BulletDecision = z.infer<typeof BulletDecisionSchema>;

/**
 * The whole decision, over identifiers only.
 *
 * This is the merge node's structured-output schema, so the closed vocabulary is
 * enforced by the same mechanism every other node's output is.
 */
export const MergePlanSchema = z.object({
  entries: z.array(EntryDecisionSchema).default([]),
  bullets: z.array(BulletDecisionSchema).default([]),
});
export type MergePlan = z.infer<typeof MergePlanSchema>;

/** The fields two sources can disagree about for a role they both describe. */
export const CONFLICT_FIELDS = ['company', 'title', 'start', 'end'] as const;

/**
 * The details about the PERSON two sources can disagree about.
 *
 * One value each, so a second source cannot be appended the way a bullet can:
 * two emails is a disagreement, and the candidate says which is theirs now.
 */
export const DETAIL_FIELDS = ['name', 'email', 'phone', 'location'] as const;
export type DetailField = (typeof DETAIL_FIELDS)[number];

export type ConflictField =
  (typeof CONFLICT_FIELDS)[number] | (typeof DETAIL_FIELDS)[number];
export const ConflictFieldSchema = z.enum([
  ...CONFLICT_FIELDS,
  ...DETAIL_FIELDS,
]);

/** Where a detail conflict lives: the resume's own header, not an entry. */
export const PROFILE_REF = 'profile';
const ConflictScopeSchema = z.union([EntryRefSchema, z.literal(PROFILE_REF)]);

/**
 * A disagreement between two sources about a role they both describe.
 *
 * Carries both values, because the candidate cannot choose between values they
 * cannot see. The **plan** still carries none: a conflict is an output of
 * matching, not an instruction to the model.
 */
export const MergeConflictSchema = z.object({
  existing: ConflictScopeSchema,
  incoming: ConflictScopeSchema,
  field: ConflictFieldSchema,
  existing_value: z.string(),
  incoming_value: z.string(),
});
export type MergeConflict = z.infer<typeof MergeConflictSchema>;

/** How the candidate resolved one conflict: which side's value to keep. */
export const ConflictResolutionSchema = z.object({
  existing: ConflictScopeSchema,
  field: ConflictFieldSchema,
  keep: z.enum(['existing', 'incoming']),
});
export type ConflictResolution = z.infer<typeof ConflictResolutionSchema>;

/* ------------------------------------------------------------------ *
 * Normalization — the rules the deterministic pass is built from
 * ------------------------------------------------------------------ */

/** Case, accents, punctuation and repeated whitespace, all flattened. */
function flatten(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Corporate suffixes that distinguish no employer from any other. */
const COMPANY_SUFFIXES =
  /\b(inc|inc?orporated|llc|ltd|limited|gmbh|bv|nv|sa|ag|plc|co|corp|corporation|company|group|holdings)\b/g;

export function normalizeEmployer(value: string): string {
  return flatten(value)
    .replace(COMPANY_SUFFIXES, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Seniority is NOT stripped. "Senior Engineer" and "Engineer" at one employer are
 * plausibly two roles — a promotion — and collapsing them would erase a career
 * step the candidate earned. Only punctuation and spacing are flattened.
 */
export function normalizeTitle(value: string): string {
  return flatten(value);
}

/** A bullet, flattened. Two bullets equal after this say the same thing. */
export function normalizeBullet(value: string): string {
  return flatten(value);
}

/** A link, as an address: scheme, `www.` and a trailing slash distinguish nothing. */
export function normalizeUrl(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '');
}

/** How two values of one person detail are compared. */
function normalizeDetail(field: DetailField, value: string): string {
  if (field === 'email') return value.trim().toLowerCase();
  if (field === 'phone') return value.replace(/[^\d+]/g, '');
  return flatten(value);
}

/* ------------------------------------------------------------------ *
 * Validation
 * ------------------------------------------------------------------ */

export type PlanValidation = { ok: true } | { ok: false; reason: string };

function entryRefs(resume: ResumeObject): Set<string> {
  return new Set(resume.experience.map((_, i) => entryRef(i)));
}

function bulletRefs(resume: ResumeObject): Set<string> {
  const refs = new Set<string>();
  resume.experience.forEach((exp, i) =>
    exp.bullets.forEach((_, b) => refs.add(bulletRef(i, b))),
  );
  return refs;
}

/**
 * Every identifier the plan names must have been in the plan's input.
 *
 * Rejects the plan **in full**. There is no partial application, because a plan
 * that is half-trustworthy is a plan whose trustworthy half nobody can identify.
 */
export function validatePlan(
  plan: MergePlan,
  existing: ResumeObject,
  incoming: ResumeObject,
): PlanValidation {
  const existingEntries = entryRefs(existing);
  const existingBullets = bulletRefs(existing);
  const incomingEntries = entryRefs(incoming);
  const incomingBullets = bulletRefs(incoming);

  for (const d of plan.entries) {
    if (!incomingEntries.has(d.incoming))
      return { ok: false, reason: `unknown incoming entry: ${d.incoming}` };
    if (d.same_as !== undefined && !existingEntries.has(d.same_as))
      return { ok: false, reason: `unknown existing entry: ${d.same_as}` };
  }
  for (const d of plan.bullets) {
    if (!incomingBullets.has(d.incoming))
      return { ok: false, reason: `unknown incoming bullet: ${d.incoming}` };
    if (d.duplicate_of !== undefined && !existingBullets.has(d.duplicate_of))
      return {
        ok: false,
        reason: `unknown existing bullet: ${d.duplicate_of}`,
      };
  }

  const seen = new Set<string>();
  for (const d of [...plan.entries, ...plan.bullets]) {
    if (seen.has(d.incoming))
      return { ok: false, reason: `decided twice: ${d.incoming}` };
    seen.add(d.incoming);
  }
  return { ok: true };
}

/* ------------------------------------------------------------------ *
 * The deterministic pass
 * ------------------------------------------------------------------ */

export interface DeterministicMatch {
  /** What the rules settled without a model. */
  plan: MergePlan;
  /** Incoming entry refs the rules could not decide. Empty ⇒ no model call. */
  residue: string[];
}

const sameRole = (a: Experience, b: Experience): boolean =>
  normalizeEmployer(a.company) === normalizeEmployer(b.company) &&
  normalizeTitle(a.title) === normalizeTitle(b.title) &&
  a.start === b.start &&
  a.end === b.end;

/**
 * Match what the rules can settle; leave the rest for the model.
 *
 * Two reasons this runs first. Cost: `llm-cost-optimization` (#11) is the change
 * authored from a measured 7x overrun, and its lesson is that the cheapest call
 * is the one not made — most re-uploads of one's own resume differ in wording,
 * not in which jobs they list. And reviewability: when this matches two entries,
 * the reason is a rule someone can read, which is worth more than a marginally
 * higher match rate on the cases it declines.
 */
export function matchDeterministically(
  existing: ResumeObject,
  incoming: ResumeObject,
): DeterministicMatch {
  const entries: EntryDecision[] = [];
  const bullets: BulletDecision[] = [];
  const residue: string[] = [];

  const existingBulletIndex = new Map<string, string>();
  existing.experience.forEach((exp, i) =>
    exp.bullets.forEach((b, bi) => {
      const key = normalizeBullet(b);
      if (key && !existingBulletIndex.has(key))
        existingBulletIndex.set(key, bulletRef(i, bi));
    }),
  );

  incoming.experience.forEach((inc, i) => {
    const matchIndex = existing.experience.findIndex((ex) => sameRole(ex, inc));
    if (matchIndex >= 0) {
      entries.push({ incoming: entryRef(i), same_as: entryRef(matchIndex) });
    } else if (
      // An employer the record has never heard of cannot be a role it already
      // holds, whatever the wording. That is decidable here, so it is decided
      // here rather than paid for.
      !existing.experience.some(
        (ex) =>
          normalizeEmployer(ex.company) === normalizeEmployer(inc.company),
      )
    ) {
      entries.push({ incoming: entryRef(i) });
    } else {
      residue.push(entryRef(i));
    }

    inc.bullets.forEach((b, bi) => {
      const found = existingBulletIndex.get(normalizeBullet(b));
      if (found)
        bullets.push({ incoming: bulletRef(i, bi), duplicate_of: found });
    });
  });

  return { plan: { entries, bullets }, residue };
}

/* ------------------------------------------------------------------ *
 * Conflicts
 * ------------------------------------------------------------------ */

/**
 * Where two sources describe the same role differently.
 *
 * The system does not choose. Every tempting heuristic is wrong: "prefer the more
 * recent source" assumes recency implies accuracy, and a resume written last week
 * can hold a typo a 2022 one does not; "prefer the longer value" prefers
 * verbosity. The existing value stands **provisionally**, and the difference is
 * put to the candidate — the same principle as the interview: when the system
 * does not know, it asks.
 */
export function findConflicts(
  plan: MergePlan,
  existing: ResumeObject,
  incoming: ResumeObject,
): MergeConflict[] {
  const conflicts: MergeConflict[] = detailConflicts(existing, incoming);
  for (const d of plan.entries) {
    if (!d.same_as) continue;
    const ei = Number(d.same_as.split('.')[1]);
    const ii = Number(d.incoming.split('.')[1]);
    const ex = existing.experience[ei];
    const inc = incoming.experience[ii];
    if (!ex || !inc) continue;
    for (const field of CONFLICT_FIELDS) {
      if (ex[field] !== inc[field]) {
        conflicts.push({
          existing: d.same_as,
          incoming: d.incoming,
          field,
          existing_value: ex[field],
          incoming_value: inc[field],
        });
      }
    }
  }
  return conflicts;
}

/** The value of one person detail, wherever the schema keeps it. */
function detailOf(resume: ResumeObject, field: DetailField): string {
  return (field === 'name' ? resume.name : resume.contact[field]) ?? '';
}

/**
 * Where both sources state a person detail and state it differently.
 *
 * A detail only one source states is not a disagreement — it is information the
 * other lacks, and it is added (see {@link applyMergePlan}).
 */
function detailConflicts(
  existing: ResumeObject,
  incoming: ResumeObject,
): MergeConflict[] {
  const conflicts: MergeConflict[] = [];
  for (const field of DETAIL_FIELDS) {
    const ex = detailOf(existing, field).trim();
    const inc = detailOf(incoming, field).trim();
    if (!ex || !inc) continue;
    if (normalizeDetail(field, ex) === normalizeDetail(field, inc)) continue;
    conflicts.push({
      existing: PROFILE_REF,
      incoming: PROFILE_REF,
      field,
      existing_value: ex,
      incoming_value: inc,
    });
  }
  return conflicts;
}

/* ------------------------------------------------------------------ *
 * Application
 * ------------------------------------------------------------------ */

export interface ApplyMergeResult {
  resume: ResumeObject;
  /**
   * Paths, in the RESULT, that the incoming source now also supports: an entry
   * ref such as `experience.2`, or a section such as `links` or `contact.email`.
   */
  touched: string[];
  /**
   * The details the incoming source ADDED outside experience — a filled email,
   * a new link, a new language. One per addition, so it can be counted.
   */
  added: string[];
}

/** Items of `incoming` whose key `existing` does not already hold, in order. */
function newItems<T>(
  existing: readonly T[],
  incoming: readonly T[],
  key: (item: T) => string,
): T[] {
  const seen = new Set(existing.map(key));
  const fresh: T[] = [];
  for (const item of incoming) {
    const k = key(item);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    fresh.push(item);
  }
  return fresh;
}

/**
 * Apply the plan.
 *
 * Pure, and it **copies strings — it composes none**. Every string in the result
 * is a string that was in one of the inputs, which `merge.spec.ts` asserts over
 * arbitrary inputs rather than over an example.
 *
 * Unresolved conflicts leave the existing value in place, so applying a merge the
 * candidate has not finished reviewing is conservative rather than destructive.
 */
export function applyMergePlan(
  existing: ResumeObject,
  incoming: ResumeObject,
  plan: MergePlan,
  resolutions: readonly ConflictResolution[] = [],
): ApplyMergeResult {
  const duplicates = new Set(
    plan.bullets.filter((b) => b.duplicate_of).map((b) => b.incoming),
  );
  const experience = existing.experience.map((exp) => ({
    ...exp,
    bullets: [...exp.bullets],
    tech: [...exp.tech],
  }));
  const touched: string[] = [];

  for (const decision of plan.entries) {
    const ii = Number(decision.incoming.split('.')[1]);
    const inc = incoming.experience[ii];
    if (!inc) continue;

    // A role the record does not hold: taken whole, as written.
    if (!decision.same_as) {
      experience.push({
        ...inc,
        bullets: inc.bullets.filter(
          (_, bi) => !duplicates.has(bulletRef(ii, bi)),
        ),
        tech: [...inc.tech],
      });
      touched.push(entryRef(experience.length - 1));
      continue;
    }

    const ei = Number(decision.same_as.split('.')[1]);
    const target = experience[ei];
    if (!target) continue;

    for (const field of CONFLICT_FIELDS) {
      const resolution = resolutions.find(
        (r) => r.existing === decision.same_as && r.field === field,
      );
      // No resolution ⇒ the existing value stands. Never a heuristic.
      if (resolution?.keep === 'incoming') target[field] = inc[field];
    }
    // A detail only the incoming source states is added, not asked about.
    if (!target.location?.trim() && inc.location?.trim()) {
      target.location = inc.location;
    }

    for (const [bi, bullet] of inc.bullets.entries()) {
      if (!duplicates.has(bulletRef(ii, bi))) target.bullets.push(bullet);
    }
    for (const tech of inc.tech) {
      if (
        !target.tech.some((t) => normalizeBullet(t) === normalizeBullet(tech))
      )
        target.tech.push(tech);
    }
    touched.push(entryRef(ei));
  }

  const skills = [...existing.skills];
  for (const group of incoming.skills) {
    const found = skills.findIndex(
      (g) => normalizeBullet(g.category) === normalizeBullet(group.category),
    );
    if (found < 0) {
      skills.push({ ...group, items: [...group.items] });
      continue;
    }
    const merged = [...skills[found].items];
    for (const item of group.items) {
      if (!merged.some((i) => normalizeBullet(i) === normalizeBullet(item)))
        merged.push(item);
    }
    skills[found] = { ...skills[found], items: merged };
  }

  const added: string[] = [];

  /*
   * Skills, education and certifications were always merged here; they are
   * counted now too, so a source that adds only those is not summarised as
   * adding nothing.
   */
  existing.skills.forEach((group, i) => {
    const merged = skills[i];
    for (let n = group.items.length; n < merged.items.length; n++) {
      added.push(`skills.${i}`);
    }
  });
  for (let i = existing.skills.length; i < skills.length; i++) {
    added.push(`skills.${i}`);
  }

  const education = [...existing.education];
  for (const entry of incoming.education) {
    const already = education.some(
      (e) =>
        normalizeEmployer(e.school) === normalizeEmployer(entry.school) &&
        normalizeTitle(e.degree ?? '') === normalizeTitle(entry.degree ?? ''),
    );
    if (!already) {
      education.push({ ...entry });
      added.push(`education.${education.length - 1}`);
    }
  }

  const certifications = [...existing.certifications];
  for (const cert of incoming.certifications) {
    if (
      !certifications.some((c) => normalizeBullet(c) === normalizeBullet(cert))
    ) {
      certifications.push(cert);
      added.push('certifications');
    }
  }

  /*
   * The person: a detail only the incoming source states is added; one both
   * state differently is a conflict the candidate resolved (or did not, and the
   * existing value stands).
   */
  const contact = { ...existing.contact };
  let name = existing.name;
  for (const field of DETAIL_FIELDS) {
    const ex = detailOf(existing, field).trim();
    const inc = detailOf(incoming, field).trim();
    if (!inc) continue;
    const take =
      !ex ||
      resolutions.some(
        (r) =>
          r.existing === PROFILE_REF &&
          r.field === field &&
          r.keep === 'incoming',
      );
    if (!take || normalizeDetail(field, ex) === normalizeDetail(field, inc)) {
      continue;
    }
    if (field === 'name') name = detailOf(incoming, field);
    else contact[field] = detailOf(incoming, field);
    const path = field === 'name' ? 'name' : `contact.${field}`;
    added.push(path);
    touched.push(path);
  }

  /* A headline or summary the record lacks is taken; one it has stands. */
  let headline = existing.headline;
  if (!headline?.trim() && incoming.headline?.trim()) {
    headline = incoming.headline;
    added.push('headline');
    touched.push('headline');
  }
  let summary = existing.summary;
  if (!summary.trim() && incoming.summary.trim()) {
    summary = incoming.summary;
    added.push('summary');
    touched.push('summary');
  }

  /* The lists: whatever the record does not already hold, in the source's order. */
  const union = <K extends ListField>(
    field: K,
    key: (item: ResumeObject[K][number]) => string,
  ) => {
    const fresh = newItems(
      existing[field] as ResumeObject[K][number][],
      incoming[field] as ResumeObject[K][number][],
      key,
    );
    added.push(...fresh.map(() => field));
    if (fresh.length > 0) touched.push(field);
    return [...existing[field], ...fresh] as ResumeObject[K];
  };
  const links = union('links', (l) => normalizeUrl(l.url));
  const achievements = union('achievements', (a) => normalizeBullet(a.title));
  const courses = union('courses', (c) => normalizeBullet(c.title));
  const passions = union('passions', (p) => normalizeBullet(p.title));
  const languages = union('languages', (l) => normalizeBullet(l.name));

  /* Custom sections, matched by heading; entries matched by title within one. */
  const custom_sections = existing.custom_sections.map((section) => ({
    ...section,
    entries: [...section.entries],
  }));
  const ids = new Set(custom_sections.map((s) => s.id));
  for (const section of incoming.custom_sections) {
    const match = custom_sections.find(
      (s) => normalizeBullet(s.heading) === normalizeBullet(section.heading),
    );
    if (match) {
      const fresh = newItems(match.entries, section.entries, (e) =>
        normalizeBullet(e.title),
      );
      match.entries.push(...fresh);
      added.push(...fresh.map(() => 'custom_sections'));
      if (fresh.length > 0) touched.push('custom_sections');
      continue;
    }
    let id = section.id;
    for (let n = 2; ids.has(id); n++) id = `${section.id}-${n}`;
    ids.add(id);
    custom_sections.push({ ...section, id, entries: [...section.entries] });
    added.push('custom_sections');
    touched.push('custom_sections');
  }

  /* A section the candidate renamed in the source keeps its name, unless the
     record already renamed it. */
  const section_headings = { ...existing.section_headings };
  for (const [id, heading] of Object.entries(incoming.section_headings)) {
    if (section_headings[id]?.trim() || !heading.trim()) continue;
    section_headings[id] = heading;
    added.push(`section_headings.${id}`);
    touched.push(`section_headings.${id}`);
  }

  return {
    // Re-parsed, so an applied merge is a resume the rest of the product accepts
    // — the same reasoning `PUT /runs/:id/presentation` records for validating an
    // overlay by applying it.
    resume: ResumeObjectSchema.parse({
      ...existing,
      name,
      contact,
      headline,
      summary,
      links,
      experience,
      skills,
      education,
      certifications,
      achievements,
      courses,
      passions,
      languages,
      custom_sections,
      section_headings,
    }),
    touched: [...new Set(touched)],
    added,
  };
}

/** The list fields merged as a union of items the record does not hold. */
type ListField =
  'links' | 'achievements' | 'courses' | 'passions' | 'languages';

/** What a merge would do, as counts — the only thing an API needs to return. */
export interface MergeSummary {
  new_entries: number;
  matched_entries: number;
  duplicate_bullets: number;
  new_bullets: number;
  /** Everything else the source adds: contact details, links, languages, … */
  new_details: number;
  conflicts: number;
}

export function summarizeMerge(
  plan: MergePlan,
  incoming: ResumeObject,
  conflicts: readonly MergeConflict[],
  existing?: ResumeObject,
): MergeSummary {
  const duplicates = plan.bullets.filter((b) => b.duplicate_of).length;
  /*
   * Counted from the incoming resume rather than from the plan. The plan records
   * only the bullets a decision was NEEDED for — a duplicate — so counting new
   * bullets from it would report zero for the common case of a source that adds
   * several and repeats none.
   */
  const arriving = plan.entries.reduce((total, decision) => {
    const inc = incoming.experience[Number(decision.incoming.split('.')[1])];
    return total + (inc?.bullets.length ?? 0);
  }, 0);
  return {
    new_entries: plan.entries.filter((e) => !e.same_as).length,
    matched_entries: plan.entries.filter((e) => e.same_as).length,
    duplicate_bullets: duplicates,
    new_bullets: Math.max(0, arriving - duplicates),
    /*
     * Counted by applying: the one definition of "what this merge adds" is the
     * function that adds it, so the summary cannot promise what the apply does
     * not do. Unresolved conflicts count as keeping the record's value.
     */
    new_details: existing
      ? applyMergePlan(existing, incoming, plan).added.length
      : 0,
    conflicts: conflicts.length,
  };
}
