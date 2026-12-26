import type { ReactNode } from 'react';
import {
  allowanceLow,
  allowanceReturnsOn,
  planDetails,
  planRenews,
  type UsageView,
} from '@resumegraph/core';
import { formatDay, m, rich } from '../../i18n/index.js';
import { cn } from '@/lib/utils';

export interface UpgradeContextProps {
  usage: UsageView | null;
}

/**
 * Where the reader actually stands, said before anything is sold to them.
 *
 * The strongest pricing pages put the buyer's own situation at the top —
 * "you've used everything you have" is more persuasive than any adjective,
 * because it is about them and it is checkable.
 *
 * The honest version of that is narrow: it reports what the account has, and
 * it reports the good news as readily as the bad. Somebody with plenty left is
 * told so, and is not nudged. A page that only ever says "you're running out"
 * is a page that has decided the answer before reading the number.
 *
 * Renders NOTHING until usage is known. A guess here would be a claim about the
 * reader that happens to be wrong, which is worse than silence.
 */
export function UpgradeContext({ usage }: UpgradeContextProps) {
  if (!usage) return null;

  const { remaining, limit, credits, plan } = usage;
  const name = planDetails(plan).name;
  const returnsOn = allowanceReturnsOn(usage);
  const date =
    returnsOn && formatDay(returnsOn, { month: 'long', day: 'numeric' });
  /* Free's resumes are a one-time grant: nothing comes back next month. */
  const once = !planRenews(plan);
  /* A cancelled paid plan: what is left is used, and nothing comes back. */
  const cancelled = !once && usage.renews === false;

  /*
   * Out. The most useful thing to say is when it comes back, so the reader can
   * decide to wait — which is a real option and one a seller is tempted to
   * leave out.
   */
  if (remaining <= 0) {
    return (
      <Pill tone="out">
        <strong>
          {once
            ? m.upgrade_ctx_used_all_free({ limit })
            : usage.allowance_ended
              ? m.upgrade_ctx_ended()
              : m.upgrade_ctx_used_all({ limit })}
        </strong>{' '}
        {credits > 0
          ? m.upgrade_ctx_bought_left({ count: credits })
          : once || cancelled
            ? m.upgrade_ctx_carry_on()
            : date
              ? m.upgrade_ctx_returns_on({ date })
              : m.upgrade_ctx_returns()}
      </Pill>
    );
  }

  /* Close to it. Stated as a fact, without an adjective doing the pushing. */
  if (limit > 0 && allowanceLow(usage)) {
    return (
      <Pill tone="low">
        <strong>
          {once
            ? m.upgrade_ctx_low_free({ remaining, limit })
            : m.upgrade_ctx_low({ remaining, limit })}
        </strong>{' '}
        {once
          ? m.upgrade_ctx_keep()
          : cancelled
            ? m.upgrade_ctx_no_renew()
            : date
              ? m.upgrade_ctx_refresh_on({ date })
              : m.upgrade_ctx_refresh()}
      </Pill>
    );
  }

  /*
   * Plenty left. Said plainly, and NOT dressed up as a reason to buy: somebody
   * who is comfortably inside their allowance is here to look, and telling them
   * they are fine is what makes the other two messages worth believing.
   */
  return (
    <Pill tone="ok">
      {rich(
        (s) =>
          once
            ? m.upgrade_ctx_ok_free({ ...s, remaining, limit })
            : m.upgrade_ctx_ok({ ...s, remaining, limit }),
        {
          plan: <strong>{name}</strong>,
        },
      )}
    </Pill>
  );
}

/**
 * The band itself: a pill in the page's top bar, beside the way out.
 *
 * Moved out of the pitch and up here because it is CONTEXT, not a claim — it
 * belongs with the chrome that says where you are, not in the column that
 * argues for a purchase. Keeping it in the header also stops it reading as the
 * page's opening argument, which is what a full-width tinted band under the
 * headline had started to look like.
 *
 * `tone` colours the dot ONLY. The words are identical whichever state applies,
 * and none of them is an alarm — a reader with plenty left gets the same
 * treatment as one with none, which is what makes the empty case believable
 * rather than a sales device.
 */
function Pill({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <p
      className="flex items-center gap-(--space-2) rounded-(--radius-full) border border-(--color-border) bg-(--color-surface) px-(--space-4) py-(--space-2) text-(length:--text-sm) leading-[1.4] text-(--color-text-muted) [&_strong]:font-semibold [&_strong]:text-(--color-text)"
      role="status"
    >
      {/* Only the dot changes with the state; the words say everything. */}
      <span
        className={cn(
          'size-[0.45rem] flex-none rounded-(--radius-full) bg-(--color-text-subtle)',
          (tone === 'out' || tone === 'low') && 'bg-(--color-warning)',
          tone === 'ok' && 'bg-(--color-success-ink)',
        )}
        aria-hidden="true"
      />
      <span>{children}</span>
    </p>
  );
}
