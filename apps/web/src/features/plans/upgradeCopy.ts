import { planDetails, planLimit } from '@cvgs/core';

/**
 * The words on the upgrade page, in one place.
 *
 * Separated from the markup because copy is the part of this page most likely
 * to be revised, and because it is the part that has to be checked against a
 * rule rather than a design: everything here must be TRUE of the product as it
 * ships.
 *
 * What that rules out, deliberately:
 *
 * - Counts of customers, ratings, testimonials, logos. We have none to cite,
 *   and inventing them is the fastest way to make every other claim on the page
 *   suspect.
 * - Urgency. No countdown, no "offer ends", no seats remaining. The price is
 *   the price tomorrow, and pretending otherwise is a lie with a deadline on it.
 * - Buzzwords. "AI-powered", "supercharge", "unlock", "seamless", "10x". They
 *   describe nothing, and a job seeker deciding whether to spend $68 is reading
 *   for facts.
 *
 * What it leaves is the honest version of the same job: say who each option is
 * for, what it costs in full, what happens if it goes wrong, and answer the
 * question the reader is actually stuck on.
 */

/** The free plan's monthly allowance, worded for the number it actually is. */
function freeAllowance(): string {
  const limit = planLimit('free');
  return limit === 1 ? 'one tailored resume' : `${limit} tailored resumes`;
}

/** Positioning for each option — who it is for, in the reader's own terms. */
export const AUDIENCE: Record<string, string> = {
  free: `${planDetails('free').name} covers one application a month, start to finish.`,
  pro: 'An active search, several applications a week.',
  credits: 'A handful of applications, with no plan to keep.',
};

/*
 * REMOVED from this page: the reassurance list, the card-network line and the
 * pricing FAQ.
 *
 * They are not gone from the product, which is the only reason removing them
 * was safe:
 *
 * - "cancelling keeps the period you already paid for" and "card details never
 *   reach us" are both stated on the CHECKOUT page (`CHECKOUT_ASSURANCES` in
 *   `features/checkout/checkoutCopy.ts`), one step later and immediately above
 *   the button that charges — which is where a buyer is actually weighing them.
 * - the accepted networks are shown as acceptance marks on that same page
 *   (`PaymentMarks.tsx`).
 * - the public FAQ lives on the marketing site (`apps/marketing/src/content.ts`),
 *   where it is also emitted as `FAQPage` structured data.
 *
 * What this page keeps is the decision itself: three options, their real
 * prices, and what each one includes. The rules below still bind everything
 * that remains — and if a reassurance is ever added back here, it is bound by
 * them too.
 */
