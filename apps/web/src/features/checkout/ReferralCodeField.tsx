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
import { TooManyAttemptsError } from '../../api/http.js';
import { claimRefusalText } from '../referral/claimRefusal.js';
import { seenCode } from '../referral/inviteCode.js';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/**
 * The referral code on checkout (#160).
 *
 * With a code already applied it shows that code, and says when the selected
 * option is not one it discounts. With none, an account that may still use one
 * gets a field, filled with the code of the invite it opened (`seenCode`) or
 * typed by hand; applying it claims the code, and the order summary above
 * takes the discount at once. The amount is never decided here — the server
 * prices the checkout from the claim.
 */
export function ReferralCodeField({
  item,
  invite,
  canApply,
  onApply,
}: {
  item: CheckoutItem;
  invite: ReferralInvite | null;
  /** The account has used no code and has no running subscription. */
  canApply: boolean;
  /** Claims `code`; rejects with the server's reason when it is refused. */
  onApply?: (code: string) => Promise<void>;
}) {
  const [value, setValue] = useState(() => seenCode());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (invite) {
    const covered = inviteTier(invite, item) !== null;
    return (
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
        {!covered && (
          <p className="m-0 text-(length:--text-xs) text-(--color-text-muted)">
            {m.checkout_ref_not_this()}
          </p>
        )}
      </section>
    );
  }

  if (!canApply || !onApply) return null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!value.trim() || !onApply) return;
    setBusy(true);
    setError(null);
    try {
      await onApply(value);
    } catch (err) {
      setError(
        err instanceof ReferralClaimError
          ? claimRefusalText(err.code)
          : err instanceof TooManyAttemptsError
            ? m.ref_err_too_many()
            : m.ref_err_failed(),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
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
          placeholder="XXXX-XXXX"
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
  );
}
