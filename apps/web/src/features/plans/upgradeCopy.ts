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

/**
 * The reassurances, above the fold and beside the price.
 *
 * Every one of these is enforced somewhere in the code, not merely intended:
 * cancellation preserves the paid period, card fields are provider-hosted
 * frames, and the rewrite is grounded in the resume plus confirmed answers.
 */
export const PROMISES: { title: string; body: string }[] = [
  {
    title: 'Cancel whenever you want',
    body: 'Your plan keeps working until the period you already paid for ends. No notice, no email to write, no retention offer.',
  },
  {
    title: 'We never see your card',
    body: 'Card details go straight to PayPal on their own page. They never reach us, so there is nothing on our side to leak.',
  },
  {
    title: 'A coach that works from your real experience',
    body: 'A short interview asks you about the parts of the job your resume does not yet cover, so the rewrite can draw on experience you already have but had not written down.',
  },
];

/**
 * The questions a reader is actually stuck on at this point.
 *
 * Answering the awkward ones plainly — what happens when I run out, what if I
 * only need one — is what a page like this is for. Ducking them does not stop
 * the reader wondering; it just stops them buying.
 */
export const PRICING_FAQ: { q: string; a: string }[] = [
  {
    q: 'What happens when I run out for the month?',
    a: 'Your allowance comes back at the start of the next month. If you need more before then, you can buy resumes one at a time — those never expire, and they are only used once the monthly allowance is gone.',
  },
  {
    q: 'Can I change or cancel later?',
    a: 'Yes, from your account screen, at any time. Cancelling leaves your plan running until the end of the period you have paid for, and then your account returns to Free. Nothing you have already made is taken away.',
  },
  {
    q: 'Do I need a card to try it?',
    /*
     * The number comes from the CATALOG. Spelled out by hand ("three"), it
     * survived the free plan changing and told every reader the wrong figure —
     * in two places at once, because the marketing FAQ had its own copy of it.
     */
    a: `No. Free gives you ${freeAllowance()} a month with no card and no trial countdown. It is not a demo: it is the same rewriting, at a smaller volume.`,
  },
  {
    q: 'Why is a longer term cheaper?',
    a: 'It costs us less to bill once than four times, and a longer commitment is worth something to us. We pass that on rather than pocket it. The full amount you will be charged is shown before you pay, every time.',
  },
  {
    q: 'What if it does not work for me?',
    a: 'Start on Free and find out before you spend anything. If a paid plan turns out not to fit, cancel and you will not be billed again — you keep the rest of the period you paid for.',
  },
];

/**
 * The card networks a buyer can pay with.
 *
 * Named because "which cards do you take?" is a real question and an unanswered
 * one costs a sale — and because the answer is checkable rather than flattering.
 * These are the networks PayPal's own card form offers on our account, so the
 * list is a fact about the integration, not a badge wall.
 *
 * No logos: using a network's mark is a licensing question, and a plain list
 * answers the reader's question exactly as well.
 */
export const CARD_NETWORKS = [
  'Visa',
  'Mastercard',
  'American Express',
  'Maestro',
  'Diners Club',
] as const;
