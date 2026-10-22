import { checkoutAssurances } from './checkoutCopy.js';
import { IconCheck } from '@tabler/icons-react';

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
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-(--space-4) p-0">
      {checkoutAssurances().map(({ title, body }) => (
        <li
          key={title}
          className="rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-4)"
        >
          <h2 className="flex items-center gap-(--space-2) text-(length:--text-sm) font-semibold text-(--color-text)">
            <span className="flex size-[1.4rem] flex-none items-center justify-center rounded-(--radius-sm) bg-(--color-success-weak) text-(--color-success-ink)">
              <IconCheck size={14} />
            </span>
            {title}
          </h2>
          <p className="mt-(--space-2) text-xs/[1.55] text-pretty text-(--color-text-muted)">
            {body}
          </p>
        </li>
      ))}
    </ul>
  );
}
