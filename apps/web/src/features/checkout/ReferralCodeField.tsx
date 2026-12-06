import { useState, type FormEvent } from 'react';
import { IconCircleCheck, IconTicket } from '@tabler/icons-react';
import {
  formatReferralCode,
  inviteTier,
  type CheckoutItem,
  type ReferralInvite,
} from '@resumegraph/core';
import { m } from '../../i18n/index.js';
import { ReferralClaimError } from '../../api/referral.js';
import { CouponRedeemError } from '../../api/coupons.js';
import { TooManyAttemptsError } from '../../api/http.js';
import { claimRefusalText } from '../referral/claimRefusal.js';
import { seenCode } from '../referral/inviteCode.js';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** Why a code was refused, in the reader's language. */
function refusalText(err: unknown): string {
  if (err instanceof TooManyAttemptsError) return m.ref_err_too_many();
  if (!(
    err instanceof CouponRedeemError || err instanceof ReferralClaimError
  )) {
    return m.ref_err_failed();
  }
  switch (err.code) {
    case 'invalid_code':
      return m.checkout_code_invalid();
    case 'unknown_coupon':
      return m.ref_err_unknown();
    case 'coupon_used':
      return m.coupon_err_used();
  }
  if (err instanceof CouponRedeemError) {
    return err.code === 'has_subscription'
      ? m.coupon_err_has_subscription()
      : m.ref_err_failed();
  }
  return claimRefusalText(err.code);
}

/**
 * The referral or coupon code on checkout (#160, #164).
 *
 * An applied referral code is shown, with a note when the selected option is
 * not one it discounts. An account that may still use a code gets a field,
 * filled with the code of the invite it opened (`seenCode`) or typed by hand.
 * The amount is never decided here: the server prices the checkout from the
 * claim, and a coupon changes the plan itself.
 */
export function ReferralCodeField({
  item,
  invite,
  canApply,
  onApply,
}: {
  item: CheckoutItem;
  invite: ReferralInvite | null;
  /** The account may still use a referral code or a coupon. */
  canApply: boolean;
  /** Applies `code`; rejects with the server's reason when it is refused. */
  onApply?: (code: string) => Promise<void>;
}) {
  const [value, setValue] = useState(() => seenCode());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!value.trim() || !onApply) return;
    setBusy(true);
    setError(null);
    try {
      await onApply(value);
    } catch (err) {
      setError(refusalText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {invite && (
        <section
          aria-label={m.checkout_ref_title()}
          className="grid gap-(--space-1) rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-4)"
        >
          <p
            role="status"
            className="m-0 flex items-center gap-(--space-2) text-(length:--text-sm) font-semibold text-(--color-success-ink)"
          >
            <IconCircleCheck className="size-5 flex-none" stroke={1.75} />
            {m.checkout_ref_applied({ code: formatReferralCode(invite.code) })}
          </p>
          {inviteTier(invite, item) === null && (
            <p className="m-0 text-(length:--text-xs) text-(--color-text-muted)">
              {m.checkout_ref_not_this()}
            </p>
          )}
        </section>
      )}
      {canApply && onApply && (
        <form
          onSubmit={(e) => void submit(e)}
          className="grid gap-(--space-2) rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-4)"
        >
          <label
            htmlFor="checkout-ref-code"
            className="flex items-center gap-(--space-2) text-(length:--text-sm) font-semibold"
          >
            <IconTicket className="size-4 flex-none" stroke={1.75} />
            {m.checkout_ref_title()}
          </label>
          <div className="flex gap-(--space-2)">
            <Input
              id="checkout-ref-code"
              value={value}
              autoComplete="off"
              spellCheck={false}
              className="font-mono uppercase"
              aria-invalid={error !== null}
              aria-describedby={error ? 'checkout-ref-error' : undefined}
              onChange={(e) => setValue(e.target.value)}
            />
            <Button type="submit" variant="outline" loading={busy}>
              {m.checkout_ref_apply()}
            </Button>
          </div>
          {error && (
            <p
              id="checkout-ref-error"
              role="alert"
              className="m-0 text-(length:--text-sm) text-(--color-danger)"
            >
              {error}
            </p>
          )}
        </form>
      )}
    </>
  );
}
