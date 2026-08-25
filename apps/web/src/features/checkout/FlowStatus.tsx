import { FLOW_STATUS } from './checkoutCopy.js';

/**
 * The strip opposite the back control: where the reader is, and that the page
 * is secure.
 *
 * Both halves are stated rather than illustrated. A progress BAR would need a
 * denominator this flow does not really have — checkout is reachable from the
 * plan page, from a paywall, and from a link, and drawing two thirds of a bar
 * would be inventing a journey for readers who did not take it. "Step 2 of 2"
 * is true from every entrance: something was chosen, now it is paid for.
 *
 * The dot is decorative and `aria-hidden`; the words carry the meaning, so a
 * reader who cannot see a green dot loses nothing.
 */
export function FlowStatus() {
  return (
    <p className="checkout-status">
      <span className="checkout-status__secure">
        <span className="checkout-status__dot" aria-hidden="true" />
        {FLOW_STATUS.secure}
      </span>
      <span className="checkout-status__sep" aria-hidden="true">
        /
      </span>
      <span>{FLOW_STATUS.step}</span>
    </p>
  );
}
