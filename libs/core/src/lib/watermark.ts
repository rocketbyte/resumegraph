import type { Watermark } from '@resumekit/schema';
import {
  BRAND_NAME,
  planHasGrant,
  type PlanId,
  type ReservationSource,
} from './plans.js';

/**
 * The mark laid over every page of a resume a free account has not paid for
 * (`resume-watermark`, #169): the product's name, repeated tilted across the
 * whole page in its brand azure.
 *
 * Fixed HERE, never read from a request: the candidate's own client writes the
 * presentation, so a mark it must not remove — or fade, or recolour to white —
 * is not something any request may describe.
 *
 * - **Tiled**: the name repeats, tilted, over the whole sheet, so it crosses
 *   every column of every layout and no crop or cover-up removes it.
 * - **`#0071e3`**, `--blue-500` in `libs/ui-tokens` (the landing page's
 *   `--m-brand`): the mark reads as the product's, not as a smudge.
 * - **Faint** (0.08, lighter than one mark would be because it repeats), so
 *   the resume stays readable: a free file still has to be
 *   one a candidate can use, and the mark is a picture, so screening software
 *   reads the same text with or without it.
 */
export const BRAND_WATERMARK: Watermark = Object.freeze({
  text: BRAND_NAME,
  position: 'tiled',
  color: '#0071e3',
  opacity: 0.08,
});

/**
 * Whether a resume's files carry the brand mark: the one place the rule
 * lives. The export routes, the share page and the editor's preview all ask
 * it, so the file, the link and the preview cannot disagree.
 *
 * Clean when either was paid for:
 * - **the account** — a plan that grants `template_export` (Pro; a retired
 *   plan keeps its grants, so it keeps its clean files);
 * - **the resume** — tailored on a paid plan's monthly allowance, or on a
 *   purchased credit. It stays clean after a downgrade: it was paid for.
 *
 * Marked otherwise: tailored with the free plan's one-time grant, or started
 * blank (nothing drew, so nothing paid) on a free account. `fundedBy` is
 * absent for a blank resume and for one tailored before the source was kept;
 * those follow the account.
 */
export function exportWatermarks(
  plan: PlanId,
  fundedBy?: ReservationSource,
): readonly Watermark[] {
  if (planHasGrant(plan, 'template_export')) return NONE;
  return fundedBy === 'allowance' || fundedBy === 'credit' ? NONE : BRAND;
}

const NONE: readonly Watermark[] = Object.freeze([]);
const BRAND: readonly Watermark[] = Object.freeze([BRAND_WATERMARK]);
