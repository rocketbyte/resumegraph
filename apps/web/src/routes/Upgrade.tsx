import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CREDITS,
  defaultTerm,
  formatReferralCode,
  offeredPlans,
  parseCheckoutIntent,
  planDetails,
  planTerms,
  type BillingTerm,
  type CheckoutItem,
  type ReferralInvite,
  type UsageView,
} from '@resumegraph/core';
import { CreditsCard } from '../features/plans/CreditsCard.js';
import { PlanCard } from '../features/plans/PlanCard.js';
import { UpgradeContext } from '../features/plans/UpgradeContext.js';
import { AUDIENCE } from '../features/plans/upgradeCopy.js';
import { m } from '../i18n/index.js';
import { percentText, topPercent } from '../features/referral/format.js';
import { IconArrowLeft, IconGift } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';

export interface UpgradeProps {
  usage: UsageView | null;
  onStart: (item: CheckoutItem) => void;
  /** Moves the held subscription onto another term; see `PlanCard`. */
  onSwitchTerm?: (term: BillingTerm) => Promise<void>;
  /** Injected for tests; how leaving the page happens. */
  onBack?: () => void;
  /**
   * The account's referral discount (#160), while it lasts: every card it
   * covers shows its first payment at the discounted price.
   */
  invite?: ReferralInvite | null;
}

/**
 * The page where a plan is chosen.
 *
 * Deliberately WITHOUT the app's chrome. Every other screen is a workspace and
 * belongs inside the rail; this one is a decision, and the sidebar beside it is
 * a column of invitations to go and do something else instead. Taking it away
 * is not a trick — the way back is the first thing on the page, and larger and
 * plainer than the rail's own affordance was.
 *
 * The selling here is meant to be honest, which is a constraint on the copy
 * rather than a lack of ambition: state who each option is for, show the full
 * amount before it is charged, say plainly what happens if the reader changes
 * their mind, and answer the question they are stuck on. What is absent is
 * absent on purpose — no invented customer counts, no testimonials we cannot
 * source, no countdown. See `upgradeCopy.ts`.
 */
export function Upgrade({
  usage,
  onStart,
  onSwitchTerm,
  onBack,
  invite = null,
}: UpgradeProps) {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const intent = useMemo(
    () =>
      parseCheckoutIntent({
        plan: params.get('plan'),
        term: params.get('term'),
        credits: params.get('credits'),
      }),
    [params],
  );

  const cards = offeredPlans();
  const paid = cards.find(({ id }) => planTerms(id));

  const [term, setTerm] = useState<BillingTerm>(
    intent?.kind === 'subscription'
      ? intent.term
      : (paid && defaultTerm(paid.id)) || 'quarterly',
  );
  const [quantity, setQuantity] = useState(
    intent?.kind === 'credits' ? intent.quantity : CREDITS.min_quantity,
  );

  const currentPlan = usage?.plan;

  /*
   * Back goes to wherever they came from, not to a fixed screen: this page is
   * reachable from the sidebar, from a run that hit its limit, and from a link.
   * Sending everyone to the same place would strand two of those three.
   */
  const goBack = onBack ?? (() => navigate(-1));

  return (
    <div className="min-h-screen overflow-y-auto bg-ground px-(--space-5) pt-(--space-5) pb-(--space-8) text-(--color-text) max-[700px]:px-(--space-4) max-[700px]:pt-(--space-4)">
      {/*
       * The way out and the reader's own numbers share the top line. The usage
       * pill is chrome — where you stand — rather than part of the pitch, and
       * under the headline it had begun to read as the page's opening argument.
       */}
      <div className="mx-auto mb-(--space-6) flex max-w-[64rem] flex-wrap items-center justify-between gap-(--space-4)">
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={goBack}
        >
          <IconArrowLeft />
          {m.common_back()}
        </Button>
        <UpgradeContext usage={usage} />
      </div>

      <header className="mx-auto mb-(--space-6) max-w-[40rem] text-center max-[700px]:mb-(--space-5)">
        {/*
         * The headline names the DECISION, not the product. Somebody on this
         * page already knows what the product is — they clicked through from
         * inside it — and a second pitch reads as stalling.
         */}
        <h1 className="text-[length:clamp(var(--text-xl),1.2rem_+_1.6vw,var(--text-3xl))] leading-(--leading-tight) font-bold tracking-(--tracking-tight) text-balance">
          {m.upgrade_title()}
        </h1>
        {invite && invite.offers.length > 0 && (
          <p
            role="status"
            className="mx-auto mt-(--space-4) flex w-fit items-center gap-(--space-2) rounded-(--radius-full) bg-(--color-success-weak) px-(--space-4) py-(--space-2) text-(length:--text-sm) font-semibold text-(--color-success-ink)"
          >
            <IconGift className="size-4 flex-none" stroke={1.75} />
            {m.upgrade_referral_banner({
              code: formatReferralCode(invite.code),
              percent: percentText(topPercent(invite.offers)),
            })}
          </p>
        )}
      </header>

      <div className="mx-auto mt-(--space-6) mb-(--space-4) grid w-full max-w-[64rem] flex-1 grid-cols-[repeat(auto-fit,minmax(min(100%,16.5rem),19.5rem))] [align-content:safe_center] items-stretch justify-center gap-(--space-5)">
        {cards.map(({ id, details }) => (
          /*
           * Who it is for, INSIDE the card, as its tagline. It used to sit in a
           * reserved line above each card, which needed a min-height hack to
           * keep three cards starting level and still drifted from the card it
           * described whenever the grid rewrapped.
           */
          <PlanCard
            key={id}
            id={id}
            details={details}
            isCurrent={currentPlan === id}
            subscription={usage?.subscription}
            onSwitchTerm={onSwitchTerm}
            term={term}
            onTerm={setTerm}
            onStart={onStart}
            audience={AUDIENCE[id]}
            /* Side by side, so only the difference between them is listed. */
            differential
            invite={invite}
          />
        ))}

        {paid && (
          <CreditsCard
            quantity={quantity}
            onQuantity={setQuantity}
            plan={paid.id}
            term={term}
            onStart={onStart}
            audience={AUDIENCE['credits']}
            invite={invite}
          />
        )}
      </div>

      {/*
       * The page's last line. Currency because every figure above is bare, and
       * the way out because a pricing page that never says how to leave is
       * quietly hoping you will not ask.
       */}
      <p className="mx-auto mt-(--space-6) max-w-[64rem] text-center text-(length:--text-sm) text-(--color-text-muted)">
        {m.upgrade_prices_note()}
      </p>

      {currentPlan && !cards.some((c) => c.id === currentPlan) && (
        <p
          className="mx-auto mt-(--space-6) max-w-[44rem] text-center text-(length:--text-sm) text-(--color-text-muted)"
          role="status"
        >
          {m.plans_retired({ plan: planDetails(currentPlan).name })}
        </p>
      )}
    </div>
  );
}
