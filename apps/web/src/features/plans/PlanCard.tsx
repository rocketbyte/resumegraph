import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  planTerms,
  planUpgradeFrom,
  referralPrice,
  termSaving,
  type BillingTerm,
  type CheckoutItem,
  type PlanDetails,
  type PlanId,
  type ReferralInvite,
  type SubscriptionView,
} from '@resumegraph/core';
import { PlanLine } from './PlanLine.js';
import { TermPrice, TermTabs } from './TermTabs.js';
import { INCLUDE_ITEM, includeIcon, planCard } from './planStyles.js';
import {
  billingTermAdverb,
  billingTermName,
  formatMoney,
  planIncludesLines,
  planTagline,
  unlimitedNote,
} from '../../i18n/core-text.js';
import { formatDate as formatDay, m } from '../../i18n/index.js';
import { percentText } from '../referral/format.js';
import { IconCheck, IconSparkles } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';

export interface PlanCardProps {
  id: PlanId;
  details: PlanDetails;
  /** The caller holds this PLAN. Which term they hold is `subscription.term`. */
  isCurrent: boolean;
  /**
   * The caller's subscription, when they hold one. With it, "current" means
   * the plan AND the term held: another term of the same plan is a switch, not
   * something the caller already has.
   */
  subscription?: SubscriptionView | null;
  /**
   * Move the held subscription onto `term`. Resolves once the provider's
   * approval page has been opened or the change applied; rejects on failure.
   * Absent where switching is not offered.
   */
  onSwitchTerm?: (term: BillingTerm) => Promise<void>;
  term: BillingTerm;
  onTerm: (term: BillingTerm) => void;
  onStart: (item: CheckoutItem) => void;
  /**
   * List only what this plan ADDS over the next cheaper one, under a line
   * naming it.
   *
   * Off by default, because the full list is the right shape where a card
   * stands alone. On where the cards are read side by side, which is the only
   * place the repetition is visible and the only place it costs anything.
   */
  differential?: boolean;
  /**
   * Positioning to show INSTEAD of the catalog's tagline — who this plan is
   * for, in the reader's own terms.
   *
   * Optional so the in-app `/plans` grid keeps the catalog's own line. The
   * upgrade page overrides it because it has room to say something sharper,
   * and because saying it inside the card keeps it attached to the card when
   * the grid rewraps.
   */
  audience?: string;
  /** The buyer's referral discount (#160): the first payment is shown at it. */
  invite?: ReferralInvite | null;
}

/** What the referral discount covers, said plainly: the first month, 3 months or year. */
const REFERRAL_CHIP: Record<BillingTerm, (p: { percent: string }) => string> = {
  monthly: m.plans_referral_first_monthly,
  quarterly: m.plans_referral_first_quarterly,
  annual: m.plans_referral_first_annual,
};

function formatDate(iso: string | undefined): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? null : formatDay(at);
}

/** One card. Priced by term when the plan has terms; a flat price when not. */
export function PlanCard({
  id,
  details,
  isCurrent,
  subscription,
  onSwitchTerm,
  term,
  onTerm,
  onStart,
  differential = false,
  audience,
  invite = null,
}: PlanCardProps) {
  const terms = planTerms(id);
  /*
   * `undefined` for the cheapest plan on sale, and for any plan that adds
   * nothing — both fall back to the full list rather than rendering a heading
   * over an empty one.
   */
  const upgrade = differential ? planUpgradeFrom(id) : undefined;
  const lines = planIncludesLines(
    id,
    upgrade ? upgrade.adds : details.includes,
  );
  const note = unlimitedNote(id);
  const saving = terms ? termSaving(id, term) : null;
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  /*
   * The term held, when the caller subscribes to this plan. A record with no
   * term is monthly — that is what absence means. With no subscription on
   * record there is no term to compare, so the plan alone decides.
   */
  const complimentary = subscription?.complimentary === true;
  /*
   * A complimentary plan is billed on no term at all, so every tab of it is
   * simply the plan held.
   */
  const heldTerm =
    isCurrent && subscription && !complimentary
      ? (subscription.term ?? 'monthly')
      : null;
  const holdsSelected = isCurrent && (heldTerm === null || heldTerm === term);
  const pendingCancel = subscription?.cancel_at_period_end === true;
  const pastDue = isCurrent && subscription?.status === 'past_due';
  const renewsOn = formatDate(subscription?.current_period_end);
  /* A switch already approved, billed from the next renewal. */
  const pending = isCurrent ? subscription?.pending_term : undefined;
  const pendingOn = formatDate(pending?.effective_at) ?? renewsOn;
  const selectedIsPending = pending?.term === term;
  /*
   * The first payment at the referral price, on a plan the buyer would be
   * starting — never on one they hold, whose first payment is long made.
   */
  const billed = terms?.[term]?.billed_cents;
  const referral =
    !isCurrent && billed !== undefined
      ? referralPrice(invite, { kind: 'subscription', plan: id, term }, billed)
      : null;

  async function switchTerm(): Promise<void> {
    if (!onSwitchTerm) return;
    setSwitching(true);
    setSwitchError(null);
    try {
      await onSwitchTerm(term);
    } catch {
      setSwitchError(m.plans_switch_error());
    } finally {
      setSwitching(false);
    }
  }

  return (
    <article className={planCard(details.featured)}>
      {/*
       * Which plan the shopper is being pointed at. Stated as our own
       * recommendation, not as a popularity claim: `featured` records an
       * editorial choice, and "most popular" would assert a fact about other
       * people's purchases that nothing on this page can substantiate.
       */}
      {details.featured && (
        <span className="absolute top-[calc(var(--space-3)*-1)] left-(--space-5) bg-(--color-accent) text-(--color-on-accent) tracking-(--tracking-caps) uppercase rounded-(--radius-full) px-(--space-3) py-(--space-1) text-(length:--text-xs) font-semibold whitespace-nowrap">
          {m.plans_recommended()}
        </span>
      )}

      <header className="grid gap-(--space-1)">
        <div className="flex items-center justify-between gap-(--space-3)">
          <h2 className="text-(length:--text-lg) font-bold tracking-[-0.01em]">
            {details.name}
          </h2>
          {/*
           * One slot, two possible occupants. A card the reader already holds
           * says so; otherwise a term that genuinely saves money says how much.
           * Never both: "current plan" and a discount side by side would be
           * selling something to somebody who has already bought it.
           */}
          {holdsSelected ? (
            <span className="border border-(--color-border) bg-(--color-surface) tracking-(--tracking-caps) uppercase rounded-(--radius-full) px-(--space-3) py-(--space-1) text-(length:--text-xs) font-semibold whitespace-nowrap">
              {m.plans_current_plan()}
            </span>
          ) : selectedIsPending ? (
            <span className="border border-(--color-border) bg-(--color-surface) tracking-(--tracking-caps) uppercase rounded-(--radius-full) px-(--space-3) py-(--space-1) text-(length:--text-xs) font-semibold whitespace-nowrap">
              {pendingOn
                ? m.plans_starts_on({ date: pendingOn })
                : m.plans_starts_renewal()}
            </span>
          ) : referral ? (
            /*
             * The invite's discount takes the slot: it is the bigger and more
             * immediate saving, and the price below already carries it.
             */
            <span className="bg-(--color-success-weak) text-(--color-success-ink) rounded-(--radius-full) px-(--space-3) py-(--space-1) text-(length:--text-xs) font-semibold whitespace-nowrap">
              {REFERRAL_CHIP[term]({ percent: percentText(referral.percent) })}
            </span>
          ) : (
            saving && (
              /*
               * DERIVED, and carrying BOTH figures. The percentage alone is a
               * feeling; the amount is the thing a reader can check against
               * the billed total below. `termSaving` returns null when a term
               * is not actually cheaper, so no zero discount can appear here.
               */
              <span className="bg-(--color-success-weak) text-(--color-success-ink) rounded-(--radius-full) px-(--space-3) py-(--space-1) text-(length:--text-xs) font-semibold whitespace-nowrap">
                {m.plans_save({
                  amount: formatMoney(saving.saved_cents),
                  percent: saving.saved_percent.toFixed(0),
                })}
              </span>
            )
          )}
        </div>
        {/*
         * Positioning sits with the name, ahead of the number: who a plan is
         * for is what tells a shopper whether its price is even relevant.
         */}
        <p className="text-xs/[1.5] text-(--color-text-muted)">
          {audience ?? planTagline(id)}
        </p>
      </header>

      {terms ? (
        <>
          <TermPrice plan={id} term={term} referral={referral} />
          <TermTabs
            plan={id}
            selected={term}
            onSelect={onTerm}
            featured={details.featured}
          />
        </>
      ) : (
        <p className="flex items-baseline gap-(--space-2)">
          <span className="text-(length:--text-2xl) leading-(--leading-tight) font-bold tracking-[-0.03em]">
            {formatMoney(details.price_cents)}
          </span>
        </p>
      )}

      {upgrade && (
        /*
         * Names the cheaper plan once so the list below can be only the
         * difference. Without it the reader is diffing two near-identical
         * columns by eye, which is work they will mostly decline to do.
         */
        <p className="-mb-(--space-3) text-(length:--text-sm) font-medium text-(--color-text)">
          {m.plans_everything_in({ plan: upgrade.from.name })}
        </p>
      )}

      <ul className="m-0 grid list-none content-start gap-(--space-2) p-0 text-[length:calc((var(--text-xs)+var(--text-sm))/2)] text-(--color-text-muted)">
        {lines.map((line) => (
          <li key={line} className={INCLUDE_ITEM}>
            {details.featured ? (
              <IconSparkles
                size={18}
                className={includeIcon(details.featured)}
              />
            ) : (
              <IconCheck size={18} className={includeIcon(details.featured)} />
            )}
            <span>
              <PlanLine text={line} />
            </span>
          </li>
        ))}
      </ul>

      {note && (
        <p className="text-(length:--text-sm)/[1.5] text-(--color-text)">
          {note}
        </p>
      )}

      {/*
       * Free is never bought — holding it is the absence of a subscription, and
       * "choosing" it is cancellation, which lives on the account screen where
       * the end date can be stated.
       */}
      {/*
       * Pushes everything below to the card's floor. The cards stretch to a
       * shared height, so without this the buttons sit wherever each list
       * happens to end and the row of actions is ragged.
       */}
      <div className="min-h-(--space-3) flex-1" />

      {!terms ? (
        <p className="text-center text-(--color-text-muted) rounded-lg bg-(--color-canvas-sunken) px-(--space-3) py-(--space-2) text-(length:--text-xs) font-medium">
          {isCurrent ? m.plans_note_current() : m.plans_note_fallback()}
        </p>
      ) : isCurrent && complimentary ? (
        /*
         * Granted, not bought: no provider bills it, so there is no term to
         * switch and nothing to cancel — only how long it lasts.
         */
        <p className="text-center text-(--color-text-muted) rounded-lg bg-(--color-canvas-sunken) px-(--space-3) py-(--space-2) text-(length:--text-xs) font-medium">
          {renewsOn
            ? m.plans_complimentary_until({
                plan: details.name,
                date: renewsOn,
              })
            : m.plans_complimentary({ plan: details.name })}
        </p>
      ) : isCurrent && pendingCancel ? (
        /*
         * The provider cannot revise a cancelled subscription, so no term is
         * offered — only when the plan stops, on every tab.
         */
        <p className="text-center text-(--color-text-muted) rounded-lg bg-(--color-canvas-sunken) px-(--space-3) py-(--space-2) text-(length:--text-xs) font-medium">
          {renewsOn
            ? m.plans_cancelled_until({ plan: details.name, date: renewsOn })
            : m.plans_cancelled({ plan: details.name })}
        </p>
      ) : pastDue ? (
        /*
         * The provider will not revise a subscription it is still collecting
         * on, and the one thing worth doing here is fixing the payment.
         */
        <p className="text-center text-(--color-text-muted) rounded-lg bg-(--color-canvas-sunken) px-(--space-3) py-(--space-2) text-(length:--text-xs) font-medium">
          {m.plans_past_due()}
        </p>
      ) : selectedIsPending ? (
        <p className="text-center text-(--color-text-muted) rounded-lg bg-(--color-canvas-sunken) px-(--space-3) py-(--space-2) text-(length:--text-xs) font-medium">
          {pendingOn
            ? m.plans_switching_on({
                term: billingTermName(term),
                date: pendingOn,
              })
            : m.plans_switching_renewal({ term: billingTermName(term) })}
        </p>
      ) : holdsSelected && pending && onSwitchTerm ? (
        <>
          <p className="text-center text-(--color-text-muted) rounded-lg bg-(--color-canvas-sunken) px-(--space-3) py-(--space-2) text-(length:--text-xs) font-medium">
            {pendingOn
              ? m.plans_billed_until({
                  held: billingTermAdverb(heldTerm ?? 'monthly'),
                  date: pendingOn,
                  next: billingTermAdverb(pending.term),
                })
              : m.plans_billed_until_renewal({
                  held: billingTermAdverb(heldTerm ?? 'monthly'),
                  next: billingTermAdverb(pending.term),
                })}
          </p>
          {/* Undoing is revising back onto the held term, before it bills. */}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => void switchTerm()}
            disabled={switching}
          >
            {switching
              ? m.plans_updating()
              : m.plans_keep_term({
                  term: billingTermName(heldTerm ?? 'monthly'),
                })}
          </Button>
          {switchError && (
            <p
              className="text-center text-(length:--text-sm) text-(--color-danger)"
              role="alert"
            >
              {switchError}
            </p>
          )}
        </>
      ) : holdsSelected ? (
        <>
          <p className="text-center text-(--color-text-muted) rounded-lg bg-(--color-canvas-sunken) px-(--space-3) py-(--space-2) text-(length:--text-xs) font-medium">
            {heldTerm
              ? m.plans_current_billed({ term: billingTermAdverb(heldTerm) })
              : m.plans_note_current()}
          </p>
          {/*
           * Where the subscription is managed. Cancelling lives there because it
           * states the date access ends before it acts.
           */}
          <Link
            className="-mt-(--space-2) text-center text-(length:--text-sm) text-(--color-accent)"
            to="/preferences"
          >
            {m.plans_manage()}
          </Link>
        </>
      ) : isCurrent && onSwitchTerm ? (
        <>
          <Button
            className="w-full"
            onClick={() => void switchTerm()}
            disabled={switching}
          >
            {switching
              ? m.plans_opening_paypal()
              : m.plans_switch_to({ term: billingTermName(term) })}
          </Button>
          {/*
           * The two facts a subscriber needs before switching: when it takes
           * effect, and that nothing moves today. Both are the provider's actual
           * behavior — it bills the new term from the next renewal, unprorated.
           */}
          <p className="-mt-(--space-2) text-center text-(length:--text-xs) text-(--color-text-subtle)">
            {renewsOn
              ? m.plans_starts_next_renewal_on({ date: renewsOn })
              : m.plans_starts_next_renewal()}
          </p>
          {switchError && (
            <p
              className="text-center text-(length:--text-sm) text-(--color-danger)"
              role="alert"
            >
              {switchError}
            </p>
          )}
        </>
      ) : isCurrent ? (
        <p className="text-center text-(--color-text-muted) rounded-lg bg-(--color-canvas-sunken) px-(--space-3) py-(--space-2) text-(length:--text-xs) font-medium">
          {m.plans_note_current()}
        </p>
      ) : (
        <>
          <Button
            className="w-full"
            aria-label={m.plans_subscribe_label({
              plan: details.name,
              term: billingTermAdverb(term),
            })}
            onClick={() => onStart({ kind: 'subscription', plan: id, term })}
          >
            {m.plans_choose({ plan: details.name })}
          </Button>
          {/*
           * Under the button, where the commitment is made. Enforced, not
           * merely intended: cancelling preserves the period already paid for.
           */}
          <p className="-mt-(--space-2) text-center text-(length:--text-xs) text-(--color-text-subtle)">
            {m.plans_cancel_anytime()}
          </p>
        </>
      )}
    </article>
  );
}
