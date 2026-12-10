import type { Watermark } from '@resumekit/schema';
import { planHasGrant, type PlanId } from './plans.js';

/**
 * The mark laid over every page of a file rendered for an account without
 * `template_export` (`resume-watermark`, #169).
 *
 * Fixed HERE, never read from a request: the candidate's own client writes the
 * presentation, so a mark it must not remove — or fade, or recolour to white —
 * is not something any request may describe. Diagonal so it crosses every
 * column of every layout; faint enough that the resume stays readable, because
 * a free file still has to be one a candidate can use.
 */
export const BRAND_WATERMARK: Watermark = Object.freeze({
  text: 'Made with Resume Graph',
  position: 'diagonal',
  color: '#475569',
  opacity: 0.12,
});

/**
 * The marks the server lays over a file for an account on `plan`, on top of
 * the candidate's own `presentation.watermark`.
 *
 * The one place the rule lives: the export routes, the share page and the
 * editor's preview all ask it, so the file, the link and the preview cannot
 * disagree about who gets a clean page. A retired plan keeps its grants, so it
 * keeps its clean files.
 */
export function exportWatermarks(plan: PlanId): readonly Watermark[] {
  return planHasGrant(plan, 'template_export') ? NONE : BRAND;
}

const NONE: readonly Watermark[] = Object.freeze([]);
const BRAND: readonly Watermark[] = Object.freeze([BRAND_WATERMARK]);
