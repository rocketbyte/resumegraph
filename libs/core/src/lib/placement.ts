import {
  attributedRoles,
  isPlaceable,
  roleKey,
  type AnswerAttribution,
} from './attribution.js';
import { normalizeEmployer } from './merge.js';
import type { Experience, ResumeObject } from '@resumekit/schema';
import type { AnswerPlacement } from './tailoring.js';

/**
 * Checking that the writer put answered experience under the job the candidate
 * named.
 *
 * `merge.ts` gets a guarantee of a stronger kind than anything available here,
 * and it is worth being precise about why. Merging produces no prose, so its
 * output vocabulary can be closed and invention becomes unrepresentable.
 * Writing produces prose by definition — that is the product — so no schema can
 * make a misplaced bullet impossible to *utter*.
 *
 * What a schema CAN do is make it impossible to persist silently. The writer
 * declares, per entry, which answers it drew on; the declaration is identifiers
 * from a closed set that was in its input; and a declaration contradicting the
 * candidate's attribution is rejected in full into the existing repair loop. So
 * the failure mode that remains is a writer that uses an answer and declares
 * nothing — which the prompt forbids and which cannot quietly become a *correct-
 * looking* attribution in the career record, because nothing undeclared is ever
 * attributed at all.
 */

export const PLACEMENT_PROBLEMS = [
  'unknown_entry',
  'unknown_bullet',
  'unknown_requirement',
  'not_placeable',
  'wrong_role',
] as const;
export type PlacementProblem = (typeof PLACEMENT_PROBLEMS)[number];

/** One declared placement the candidate's attribution does not support. */
export interface PlacementViolation {
  entry_index: number;
  requirement_id: string;
  problem: PlacementProblem;
}

/** What the candidate said about each answered requirement. */
export type AttributionsByRequirement = ReadonlyMap<
  string,
  AnswerAttribution | undefined
>;

/** The employer component of a role key, without re-deriving the whole key. */
function employerOf(key: string): string {
  return key.split('|')[0] ?? '';
}

/**
 * Whether an entry in the writer's output is the role a key names.
 *
 * Exact first. The lenient fallback exists for one specific case: the writer is
 * told not to alter an employer, a title or a date, but if it reformats one
 * anyway, the entry's key stops matching and EVERY citation on it would be
 * reported as a misplacement. That would turn a cosmetic drift into a repair
 * storm at writer prices — the failure mode `llm-cost-optimization` (#11) was
 * authored to stop after measuring a 7x overrun from exactly this shape of
 * mistake.
 *
 * So when the entry matches no grounding role exactly, placement falls back to
 * the employer, which is the part of the claim that matters: a bullet under the
 * wrong COMPANY is the misstatement a reference check catches, where the wrong
 * one of two titles at one employer is a lesser error that the review step and
 * the merge's conflict flow both surface anyway.
 */
export function entryIsRole(
  entry: Experience,
  key: string,
  groundingKeys: ReadonlySet<string>,
): boolean {
  const actual = roleKey(entry);
  if (actual === key) return true;
  if (groundingKeys.has(actual)) return false;
  return normalizeEmployer(entry.company) === employerOf(key);
}

/**
 * Which of the roles an attribution names does this entry correspond to.
 *
 * Exported so the enrichment resolves a placement to a role by the SAME rule
 * that accepted it. Two answers to "is this the role the candidate named" would
 * disagree eventually, and the one that disagreed silently would be the one
 * writing to the record.
 */
export function resolveNamedRole(
  entry: Experience,
  named: readonly string[],
  groundingKeys: ReadonlySet<string>,
): string | undefined {
  return named.find((key) => entryIsRole(entry, key, groundingKeys));
}

/** The role keys a grounding resume offers, as the checks index them. */
export function groundingRoleKeys(grounding: ResumeObject): Set<string> {
  return new Set(grounding.experience.map(roleKey));
}

/**
 * The answers that belong to a role of this resume and that no bullet cites.
 * One whose role the resume does not have is not counted: it may not add it.
 */
export function unplacedAnswers(
  tailored: ResumeObject,
  placements: readonly AnswerPlacement[],
  attributions: AttributionsByRequirement,
  grounding: ResumeObject,
): string[] {
  const groundingKeys = groundingRoleKeys(grounding);
  const cited = new Set(placements.flatMap((p) => p.requirement_ids));
  return [...attributions]
    .filter(
      ([id, attribution]) =>
        attribution?.kind === 'roles' &&
        !cited.has(id) &&
        tailored.experience.some((entry) =>
          resolveNamedRole(entry, attribution.role_keys, groundingKeys),
        ),
    )
    .map(([id]) => id);
}

/**
 * Every declared placement that the candidate's attribution does not support.
 *
 * Pure. Empty means every answer the writer says it used sits under a role the
 * candidate personally said it happened at.
 */
export function placementViolations(
  tailored: ResumeObject,
  placements: readonly AnswerPlacement[],
  attributions: AttributionsByRequirement,
  grounding: ResumeObject,
): PlacementViolation[] {
  const groundingKeys = groundingRoleKeys(grounding);
  const violations: PlacementViolation[] = [];

  for (const placement of placements) {
    const entry = tailored.experience[placement.entry_index];
    for (const requirement_id of placement.requirement_ids) {
      const at = { entry_index: placement.entry_index, requirement_id };
      if (!entry) {
        violations.push({ ...at, problem: 'unknown_entry' });
        continue;
      }
      if (
        placement.bullet_index !== undefined &&
        entry.bullets[placement.bullet_index] === undefined
      ) {
        violations.push({ ...at, problem: 'unknown_bullet' });
        continue;
      }
      if (!attributions.has(requirement_id)) {
        violations.push({ ...at, problem: 'unknown_requirement' });
        continue;
      }
      const attribution = attributions.get(requirement_id);
      if (!isPlaceable(attribution)) {
        violations.push({ ...at, problem: 'not_placeable' });
        continue;
      }
      const allowed = attributedRoles(attribution);
      if (!allowed.some((key) => entryIsRole(entry, key, groundingKeys))) {
        violations.push({ ...at, problem: 'wrong_role' });
      }
    }
  }
  return violations;
}
