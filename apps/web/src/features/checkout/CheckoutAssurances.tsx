import { Icon } from '../../ui/index.js';
import { checkoutAssurances } from './checkoutCopy.js';

/**
 * The two objections a reader is holding at this exact moment, as their own
 * pair of cards.
 *
 * They were a footnote inside the plan panel and are now peers of it, which is
 * the point: "can I get out of this" and "who gets my card number" are not
 * features of the plan, they are the two questions standing between a decided
 * buyer and a completed payment.
 *
 * Still beside the value rather than beside the button. A reassurance placed
 * against the payment control reads as a warning about the payment control.
 */
export function CheckoutAssurances() {
  return (
    <ul className="checkout-assure">
      {checkoutAssurances().map(({ title, body }) => (
        <li key={title} className="checkout-assure__item">
          <h2 className="checkout-assure__title">
            <span className="checkout-assure__mark">
              <Icon name="check" size={14} />
            </span>
            {title}
          </h2>
          <p className="checkout-assure__body">{body}</p>
        </li>
      ))}
    </ul>
  );
}
