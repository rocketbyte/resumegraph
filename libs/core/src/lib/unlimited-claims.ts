import { planAllowance, type MeteredOperation, type PlanId } from './plans.js';

/**
 * Every phrase the product may use to call something unlimited, in each
 * language it is sold in, and the metered work it is a claim about. `null` is
 * work no plan counts by the month: editing, and downloading.
 *
 * Matched resumes are absent on purpose. Every plan limits them, so no wording
 * that calls them unlimited is ever true.
 */
const CLAIMS: readonly [RegExp, MeteredOperation | null][] = [
  [
    /unlimited cover letters|cartas de presentación ilimitadas/gi,
    'cover_letter',
  ],
  [
    /unlimited (resume )?translations|traducciones (de currículum )?ilimitadas/gi,
    'translation',
  ],
  [
    /unlimited additions to your career profile|incorporaciones ilimitadas a tu perfil profesional/gi,
    'source_addition',
  ],
  [
    /unlimited (skills )?assessments|evaluaciones (de habilidades )?ilimitadas/gi,
    'assessment',
  ],
  [/unlimited edits|ediciones ilimitadas/gi, null],
  [/unlimited downloads|descargas ilimitadas/gi, null],
];

/**
 * Whether a plan's line calls something unlimited that the plan limits.
 *
 * The catalog decides, not a list of capped nouns: a phrase is allowed only
 * while its limit on that plan is null. Whatever still says "unlimited" once
 * the true claims are taken out is false, so a reworded line fails until its
 * phrase is added here rather than slipping past.
 */
export function hasFalseUnlimitedClaim(plan: PlanId, line: string): boolean {
  let rest = line;
  for (const [phrase, operation] of CLAIMS) {
    if (operation === null || planAllowance(plan, operation) === null) {
      rest = rest.replace(phrase, '');
    }
  }
  return /unlimited|ilimitad/i.test(rest);
}
