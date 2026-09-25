import { m } from '../../i18n/index.js';
/**
 * The words on the checkout page.
 *
 * Bound by the same rule as `upgradeCopy.ts`, and more tightly: this is the
 * last screen before money moves, so anything here that overstates the product
 * is discovered by someone who has already paid for it.
 *
 * What that rules out, deliberately:
 *
 * - Any capability claim not already in the catalog's `includes`. The bullets
 *   on this page are the catalog's own strings, rendered — not rewritten, not
 *   embellished, not supplemented with a fourth benefit that sounded good.
 * - Urgency of every kind. No "complete your order", no expiring cart, no
 *   countdown. Nothing about this selection expires, and implying it does is
 *   pressure applied at the exact moment the reader is least able to check.
 * - Social proof. We have none to cite.
 *
 * What is left is framing — headings and ordering that make a true list read
 * like something worth buying instead of a receipt. Framing is presentation,
 * and presentation is allowed to be persuasive.
 */

/**
 * The heading over the inclusions, per kind of purchase.
 *
 * Second person and present tense: "you're getting", not "plan features". The
 * reader is one click from paying and is re-checking their own decision, so
 * the heading answers "what am I buying?" rather than labelling a table.
 */
export const INCLUDES_HEADING = {
  get subscription() {
    return m.checkout_includes_subscription();
  },
  get credits() {
    return m.checkout_includes_credits();
  },
};

/**
 * The reassurances, beside the price rather than under it.
 *
 * A deliberately SHORT list — two, not the upgrade page's three. This page has
 * one job and a column of reassurance competes with it. Both of these are
 * enforced in code, not merely intended: cancellation preserves the paid
 * period, and card entry happens in provider-served frames this bundle cannot
 * read.
 *
 * Phrased as the objection, not as the feature: someone hesitating here is
 * thinking "what if I change my mind" and "who gets my card number", so those
 * are the words used.
 */
export const checkoutAssurances = (): { title: string; body: string }[] => [
  {
    title: m.checkout_assure_cancel_title(),
    body: m.checkout_assure_cancel_body(),
  },
  {
    title: m.checkout_assure_card_title(),
    body: m.checkout_assure_card_body(),
  },
];

/**
 * The line under the payment marks.
 *
 * States the mechanism rather than asserting a feeling. "Bank-level security"
 * and "100% safe" are the two phrases most common on checkout pages and
 * neither means anything checkable; that the card fields are PayPal-served
 * frames is a fact a reader could verify from the page source.
 */
export const securityNote = (): string => m.checkout_security_note();

/** The heading for the trust row. Small, factual, not a boast. */
export const securityHeading = (): string => m.checkout_security_heading();

/**
 * The status strip opposite the back control.
 *
 * `STEP` is true by whichever route the reader arrived: something is selected
 * before it can be paid for, and this is where paying happens. It is a
 * position in a flow, not a progress bar with an invented total — and there is
 * deliberately no third step, because there is no upsell after payment.
 */
export const FLOW_STATUS = {
  get secure() {
    return m.checkout_flow_secure();
  },
  get step() {
    return m.checkout_flow_step();
  },
};

/**
 * The line under the payment buttons, inside the panel.
 *
 * Names the processor rather than asserting safety in the abstract. "Your
 * payment is 100% secure" is the phrase every checkout uses and none of them
 * can substantiate; who holds the card data is a checkable fact.
 */
export const processorNote = (): string => m.checkout_processor_note();

/*
 * NOT EXPORTED, deliberately: the agreement line.
 *
 * The design places "By paying you agree to our Terms and Refund policy" under
 * the payment buttons, and it belongs there — under the button rather than as
 * a checkbox, since there is nothing here a buyer can decline and still
 * proceed.
 *
 * It is absent because neither document exists. There is no terms page, refund
 * policy or privacy policy anywhere in this repository, so the sentence would
 * assert an agreement to something nobody can read, and both links would fall
 * through the shell's catch-all route into the Documents list — the reader
 * would be told they had agreed to terms and then be shown their own files.
 *
 * A line that names a document is only honest once the document exists. When
 * those pages ship, this is the copy and `Checkout.tsx` marks the place:
 *
 *   By paying you agree to our <Terms> and <Refund policy>.
 */
