import { z } from 'zod';
import {
  AnswerAttributionSchema,
  attributedRoles,
  reconcileAttribution,
} from './attribution.js';
import { ResumeObjectSchema } from '@resumekit/schema';
import { ResumeFieldPathSchema } from '@resumekit/schema';

/**
 * The **career profile**: one per account, the accumulated record of what a
 * candidate has actually done — independent of any single job application.
 *
 * Not to be confused with {@link UserProfile}, which is the *account* (uid,
 * email, display names). Both are long-lived and they are otherwise unrelated;
 * neither type, port, nor collection name is abbreviated anywhere, so the two
 * can never be mistaken for each other in the composition root.
 *
 * @pii This is the densest personal data in the product — a superset of every
 * resume the candidate has given it, plus every answer they have typed — and the
 * only record with **no TTL by design**. Retention is "until the owner deletes
 * it", which is a deliberate trade stated to the owner rather than assumed. See
 * `career-profile-core` (#39).
 */

/** Where a fact in the record came from. */
export const PROFILE_SOURCE_KINDS = ['upload', 'run', 'manual'] as const;
export type ProfileSourceKind = (typeof PROFILE_SOURCE_KINDS)[number];
export const ProfileSourceKindSchema = z.enum(PROFILE_SOURCE_KINDS);

/**
 * One source the record was built from.
 *
 * `kind` is a closed enum on purpose: an unknown source kind is a source nobody
 * can explain, and the provenance panel's whole job is being explainable.
 *
 * `ref` points at the source where one still exists — the run id of a previous
 * tailoring. It is absent for an upload, whose file is not kept (#28), and for
 * `manual`, which refers to nothing but the candidate's own typing. Records
 * written earlier may still name an upload's storage key; it resolves to nothing.
 */
export const ProfileSourceSchema = z.object({
  id: z.string().min(1),
  kind: ProfileSourceKindSchema,
  label: z.string().min(1),
  ref: z.string().min(1).optional(),
  added_at: z.string().min(1),
});
export type ProfileSource = z.infer<typeof ProfileSourceSchema>;

/**
 * The id every hand-edited field is attributed to.
 *
 * A reserved constant rather than a minted source, because "the candidate typed
 * this" is one fact about the record and not an event that happened N times.
 */
export const MANUAL_SOURCE_ID = 'manual';

/**
 * What supports one field of the record.
 *
 * Addressed by the same path vocabulary the presentation overlay uses, so a
 * field has ONE address across every feature that annotates it — and so that
 * when `document-composition` (#37) makes paths identity-addressed, provenance
 * follows by construction rather than needing its own migration.
 */
export const ProvenanceEntrySchema = z.object({
  path: ResumeFieldPathSchema,
  source_ids: z.array(z.string().min(1)).min(1),
});
export type ProvenanceEntry = z.infer<typeof ProvenanceEntrySchema>;

/**
 * The provenance list.
 *
 * A **list**, not a `path → sources` map, for the reason recorded on
 * `ResumeEditsSchema`: the Firestore adapter writes with `set(…, { merge: true })`,
 * which deep-merges maps — so an attribution the owner cleared would survive its
 * own clearing. Merge replaces an array wholesale.
 *
 * Paths are unique: two attributions of one field is an ambiguity, not an
 * ordering question.
 */
export const ProvenanceSchema = z
  .array(ProvenanceEntrySchema)
  .refine((list) => new Set(list.map((p) => p.path)).size === list.length, {
    message: 'Each resume field path may be attributed at most once.',
  });
export type Provenance = z.infer<typeof ProvenanceSchema>;

/**
 * One thing the candidate confirmed, in their own words.
 *
 * Stored **exactly as typed** — no rewriting, no summarizing, no normalization.
 * That is the whole value of it: the writer may use what the candidate
 * confirmed, and a paraphrase is no longer what they confirmed.
 *
 * Deliberately NOT a field of the resume. Evidence is grounding material on the
 * same footing as a source document; turning it into a bullet means writing
 * prose from prose, which is where invention enters.
 *
 * @pii Freeform text about a specific person's working life.
 */
export const EvidenceEntrySchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  answer: z.string().min(1),
  run_id: z.string().min(1).optional(),
  captured_at: z.string().min(1),
  /**
   * Where the candidate said this happened.
   *
   * Optional because evidence captured before attribution existed has none, and
   * inventing one for it retroactively is the exact move this field exists to
   * prevent. Absent reads as unplaced, which is true of that evidence: nobody
   * ever asked.
   */
  attribution: AnswerAttributionSchema.optional(),
});
export type EvidenceEntry = z.infer<typeof EvidenceEntrySchema>;

/**
 * Evidence the record cannot place under a role.
 *
 * Either nobody asked (captured before attribution existed), or the candidate
 * said it happened somewhere the record does not hold, or the role it named has
 * since been edited out from under it. All three are the same thing to a reader
 * — "you told us this and we do not know where it belongs" — and all three are
 * fixed the same way, by the candidate placing it.
 *
 * Surfaced rather than swept away, because unplaced evidence is the only honest
 * destination for an answer whose home the system does not know, and an honest
 * destination nobody can see is a bin.
 */
export function unplacedEvidence(
  profile: CareerProfile,
): readonly EvidenceEntry[] {
  return profile.evidence.filter(
    (entry) =>
      reconcileAttribution(
        entry.attribution ?? { kind: 'role_not_in_record' },
        profile.resume,
      ).kind !== 'roles',
  );
}

/** The evidence the candidate placed at one role, addressed by its role key. */
export function evidenceAtRole(
  profile: CareerProfile,
  key: string,
): readonly EvidenceEntry[] {
  return profile.evidence.filter((entry) =>
    attributedRoles(
      entry.attribution &&
        reconcileAttribution(entry.attribution, profile.resume),
    ).includes(key),
  );
}

/**
 * The record itself.
 *
 * `resume` is a plain {@link ResumeObject} rather than a second, longer resume
 * shape. The schema imposes no length limit — length is a knowledge-base rule
 * about a document sent to an employer, not a property of the type — so the
 * superset is already expressible, and reusing it means the record renders
 * through every template, edits in the existing editor, and serializes with the
 * existing helper without a line of new rendering code.
 *
 * `version` is monotonic and advances on every write. It is what makes a
 * concurrent write refusable, and what lets a finished run record which state of
 * the record it was grounded in.
 */
export const CareerProfileSchema = z.object({
  owner_id: z.string().min(1),
  version: z.int().min(1),
  resume: ResumeObjectSchema,
  sources: z.array(ProfileSourceSchema).default([]),
  provenance: ProvenanceSchema.default([]),
  evidence: z.array(EvidenceEntrySchema).default([]),
  created_at: z.string().min(1),
  updated_at: z.string().min(1),
});
export type CareerProfile = z.infer<typeof CareerProfileSchema>;

/**
 * `PUT /career-profile` request.
 *
 * Carries `base_version`: the version the caller read. A mismatch is refused
 * rather than merged, because at least three surfaces write this record and two
 * of them are asynchronous. Server-owned fields (`owner_id`, `version`,
 * timestamps) are absent from the request rather than ignored in it — a client
 * that asked for something it did not get should hear about it.
 */
export const PutCareerProfileRequestSchema = z.object({
  base_version: z.int().min(0),
  resume: ResumeObjectSchema,
  sources: z.array(ProfileSourceSchema).default([]),
  provenance: ProvenanceSchema.default([]),
  evidence: z.array(EvidenceEntrySchema).default([]),
});
export type PutCareerProfileRequest = z.infer<
  typeof PutCareerProfileRequestSchema
>;

/** The sources supporting one field, in the order they were attributed. */
export function sourcesFor(
  profile: CareerProfile,
  path: string,
): readonly string[] {
  return profile.provenance.find((p) => p.path === path)?.source_ids ?? [];
}

/** The evidence captured from one run. */
export function evidenceFor(
  profile: CareerProfile,
  runId: string,
): readonly EvidenceEntry[] {
  return profile.evidence.filter((e) => e.run_id === runId);
}

/**
 * Attribute a field to the candidate's own editing, dropping whatever supported
 * it before.
 *
 * Replacing rather than appending is the point. Once the owner has retyped a
 * bullet, the uploaded document that used to support it no longer contains what
 * the field says — and a record that claims otherwise has made exactly the kind
 * of unfounded assertion the provenance panel exists to rule out.
 */
export function withManualEdit(
  profile: CareerProfile,
  path: string,
): CareerProfile {
  const others = profile.provenance.filter((p) => p.path !== path);
  return {
    ...profile,
    provenance: [...others, { path, source_ids: [MANUAL_SOURCE_ID] }],
  };
}

/**
 * Whether the record says anything at all.
 *
 * A record can exist and be empty — #40 lets a candidate create one from a name
 * and abandon it — and grounding a run on nothing would leave the writer with a
 * vacuum and every incentive to fill it. Summary, skills, experience, education
 * and certifications are the sections a tailoring can actually draw on; a name
 * and a phone number are not a career.
 */
export function careerProfileHasContent(profile: CareerProfile): boolean {
  const r = profile.resume;
  return (
    r.summary.trim().length > 0 ||
    r.skills.length > 0 ||
    r.experience.length > 0 ||
    r.education.length > 0 ||
    r.certifications.length > 0
  );
}
