import { z } from 'zod';
import { normalizeEmployer, normalizeTitle } from './merge.js';
import {
  ResumeObjectSchema,
  type Experience,
  type ResumeObject,
} from '@resumekit/schema';

/**
 * Where an answered experience actually happened.
 *
 * The interview asks what the resume did not prove — "what Terraform have you
 * run?" — and the candidate answers in prose that names no employer. Nothing in
 * that exchange says WHICH job the experience belongs to, so until this module
 * existed the `writer` chose an entry to hang the new bullet on with nothing to
 * go on but plausibility, and `profile-ingestion` then folded that guess into
 * the career record as fact, with provenance attesting a source supported it.
 *
 * Which job a thing happened at is not a judgement call and it is not derivable
 * from the answer text. It is a fact only the candidate holds. So it is captured
 * the way `merge.ts` captures every other decision it refuses to guess at: as an
 * identifier drawn from a closed set that was already in the input, chosen by
 * the person who knows, and applied by pure functions. The model never produces
 * one and never sees a choice it could influence.
 */

/* ------------------------------------------------------------------ *
 * Role identity
 * ------------------------------------------------------------------ */

/** Separator that cannot occur in a normalized component (they are `[a-z0-9 ]`). */
const KEY_SEP = '|';

/**
 * A durable identifier for one role, derived from what makes it that role.
 *
 * Positional refs (`experience.0`) are what `merge.ts` uses and it is explicit
 * that they "must not be stored": prepending a new job — which happens every
 * time the candidate changes employer — silently re-points every stored ref at
 * a different role. An attribution that quietly moves to the wrong job is worse
 * than no attribution, because it is indistinguishable from a correct one.
 *
 * So the key is the role's own natural identity, normalized through the SAME
 * functions `matchDeterministically` matches entries with. That is deliberate:
 * a key resolves against the record exactly when the merge would call the two
 * entries the same role, so attribution and merging can never disagree about
 * what "the same job" means.
 *
 * Dates are compared raw. `normalizeEmployer`/`normalizeTitle` exist to absorb
 * how humans re-type a name; a date is either the same string or a different
 * date, and flattening it would collapse roles the record deliberately keeps
 * apart (`sameRole` distinguishes two stints at one employer by their dates).
 *
 * Editing a role's employer, title, or dates changes its key and orphans the
 * attributions pointing at it. That is the intended failure: an orphaned
 * attribution surfaces as unplaced evidence the candidate can re-place, which is
 * recoverable, where a stale one is a false statement nobody can see. When
 * `document-composition` (#37) mints durable entry ids, this function is the one
 * place that changes.
 */
export function roleKey(
  entry: Pick<Experience, 'company' | 'title' | 'start' | 'end'>,
): string {
  return [
    normalizeEmployer(entry.company),
    normalizeTitle(entry.title),
    entry.start,
    entry.end,
  ].join(KEY_SEP);
}

/** Index of the entry a key names, or `-1` when the record no longer holds it. */
export function indexOfRole(resume: ResumeObject, key: string): number {
  return resume.experience.findIndex((entry) => roleKey(entry) === key);
}

/** The entry a key names, or `undefined` when the record no longer holds it. */
export function findRole(
  resume: ResumeObject,
  key: string,
): Experience | undefined {
  const at = indexOfRole(resume, key);
  return at < 0 ? undefined : resume.experience[at];
}

/* ------------------------------------------------------------------ *
 * The options the candidate chooses from
 * ------------------------------------------------------------------ */

/**
 * One role, as the interview offers it.
 *
 * Carries the display fields because the candidate cannot choose between roles
 * they cannot read, and the key because the display fields are not an identity.
 */
export const RoleOptionSchema = z.object({
  role_key: z.string().min(1),
  company: z.string().min(1),
  title: z.string().min(1),
  start: z.string().min(1),
  end: z.string().min(1),
});
export type RoleOption = z.infer<typeof RoleOptionSchema>;

/**
 * The roles a run is grounded in, as choosable options.
 *
 * Pure, and derived from the grounding resume itself, so every option the
 * candidate is offered is a role the record already holds — the closed
 * vocabulary that makes an invented attribution unrepresentable rather than
 * merely discouraged.
 *
 * Two entries that normalize to one key collapse to one option. That is correct
 * rather than lossy: the merge would treat them as one role too, so offering
 * them separately would promise a distinction the rest of the system does not
 * keep.
 */
export function roleOptions(resume: ResumeObject): RoleOption[] {
  const seen = new Set<string>();
  const options: RoleOption[] = [];
  for (const entry of resume.experience) {
    const key = roleKey(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    options.push({
      role_key: key,
      company: entry.company,
      title: entry.title,
      start: entry.start,
      end: entry.end,
    });
  }
  return options;
}

/**
 * A resume holding only the roles an uploaded document names — the grounding a
 * run has when there is no career record (#140).
 *
 * Enough for everything grounding is used for before and after the writer:
 * the roles to offer, the keys an attribution resolves against, the employer a
 * placement is checked against. It carries no bullets and no name, because
 * nothing that reads a grounding needs them and the source text has them all.
 */
export function rolesAsGrounding(
  roles: readonly Pick<Experience, 'company' | 'title' | 'start' | 'end'>[],
): ResumeObject {
  const resume = ResumeObjectSchema.parse({
    /* The schema wants a name; nothing that reads a grounding does. */
    name: '-',
    contact: {},
    summary: '',
    experience: roles.map((role) => ({ ...role, bullets: [] })),
  });
  return { ...resume, name: '' };
}

/* ------------------------------------------------------------------ *
 * The attribution itself
 * ------------------------------------------------------------------ */

/**
 * What the candidate said about where an answer's experience happened.
 *
 * Four kinds, because the honest answers to "where did you do this?" are not all
 * "at one of these jobs", and forcing the other three into a role is exactly how
 * a record acquires a fact nobody stated:
 *
 * - `roles` — at one or more roles the record holds. Multi-valued because "I
 *   used Terraform at both" is a normal answer, not an edge case.
 * - `outside_work` — a personal project, open source, volunteering. Real
 *   experience, no employer.
 * - `role_not_in_record` — a job the record does not hold yet. It CANNOT become
 *   a bullet under an existing role; it becomes unplaced evidence the candidate
 *   places later.
 * - `general` — true across a career, belonging to no single role ("I have
 *   written Python for ten years"). May colour the summary or the skills; may
 *   never become a bullet, because a bullet sits under an employer and this
 *   answer named none.
 *
 * A discriminated union rather than an optional `role_keys` array, so "the
 * candidate said it happened somewhere else" and "the candidate said nothing"
 * are different values. The second is the one the writer must refuse to place.
 */
export const AnswerAttributionSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('roles'),
    role_keys: z.array(z.string().min(1)).min(1),
  }),
  z.object({ kind: z.literal('outside_work') }),
  z.object({ kind: z.literal('role_not_in_record') }),
  z.object({ kind: z.literal('general') }),
]);
export type AnswerAttribution = z.infer<typeof AnswerAttributionSchema>;

/** The role keys an attribution names — empty for every kind but `roles`. */
export function attributedRoles(
  attribution: AnswerAttribution | undefined,
): readonly string[] {
  return attribution?.kind === 'roles' ? attribution.role_keys : [];
}

/**
 * Whether an answer may become a bullet under an employment entry at all.
 *
 * Only `roles` may. The other three describe experience the candidate has and
 * did not place under one of these employers, and the product's whole claim is
 * that it does not decide such things on their behalf.
 */
export function isPlaceable(
  attribution: AnswerAttribution | undefined,
): boolean {
  return attribution?.kind === 'roles';
}

/**
 * Drop role keys the record no longer holds.
 *
 * Applied when an attribution is read back against a record that has moved on —
 * the candidate corrected a job title, or the merge resolved a date conflict.
 * An attribution left with no resolvable role degrades to `role_not_in_record`,
 * which is the honest reading: the experience is real and the record no longer
 * says where it happened. It never degrades to a guess.
 */
export function reconcileAttribution(
  attribution: AnswerAttribution,
  resume: ResumeObject,
): AnswerAttribution {
  if (attribution.kind !== 'roles') return attribution;
  const live = attribution.role_keys.filter(
    (key) => indexOfRole(resume, key) >= 0,
  );
  if (live.length === attribution.role_keys.length) return attribution;
  return live.length > 0
    ? { kind: 'roles', role_keys: live }
    : { kind: 'role_not_in_record' };
}
