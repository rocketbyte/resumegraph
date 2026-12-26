import { randomUUID } from 'node:crypto';
import {
  allowanceEnded,
  allowanceRenews,
  allowanceUsed,
  decideReservation,
  entitledPlan,
  planRenews,
  MANUAL_PROVIDER,
  planAssessments,
  planLimit,
  planSourceAdditions,
  planTranslations,
  unlimitedWork,
  usedOf,
  type MeteredOperation,
  type Reservation,
  type ReserveOptions,
  type ReservationSource,
  type Subscription,
  type SubscriptionStore,
  type SubscriptionView,
  type Usage,
  type UsageMeter,
  type UsageView,
} from '@resumegraph/core';
import type { UsageCounters } from './counters.js';

/**
 * The metering policy — reserve/release — written once over the `UsageCounters`
 * transaction abstraction, so the exact enforcement path is the same for
 * Firestore (prod) and the in-memory store (tests).
 *
 * - `reserve`: atomically take from the plan's allowance — the month's, or
 *   Free's one-time grant — else from the purchased credit balance, else refuse.
 *   A cancelled plan's allowance stops at the end of the month it was
 *   cancelled in (`allowanceEnded`); after that only credits are drawn.
 * - `release`: atomically refund to whichever bucket the reservation drew from.
 *
 * There is no `commit`. It existed only to report a metered run to Stripe; the
 * product sells allowances and credits in advance, so a finished run generates
 * nothing to report. A reservation is spent unless it is released.
 */

/** Re-reads a stale record from the provider (`createReconciler`). */
export type Reconcile = (
  subscription: Subscription,
) => Promise<Subscription | null>;

/**
 * The subscription as the meter should judge it: re-read from the provider
 * when it is past its period end, so a lost renewal or cancellation is caught
 * by the code that enforces the plan, not only by the account screen.
 * Best-effort: a provider outage falls back to what is stored.
 */
async function currentSubscription(
  subscriptions: SubscriptionStore,
  uid: string,
  now: Date,
  reconcile?: Reconcile,
): Promise<Subscription | null> {
  const stored = await subscriptions.get(uid);
  if (!reconcile || !stored || !isStale(stored, now)) return stored;
  return reconcile(stored).catch(() => stored);
}

export function createMeter(
  counters: UsageCounters,
  subscriptions: SubscriptionStore,
  now: () => Date = () => new Date(),
  reconcile?: Reconcile,
): UsageMeter {
  return {
    async reserve(
      uid: string,
      operation: MeteredOperation = 'run',
      options: ReserveOptions = {},
    ): Promise<Reservation | null> {
      /*
       * The subscription is read BEFORE the transaction rather than inside it.
       * A plan change landing in the same instant would at worst apply from the
       * next run, and threading a second document read through the counter
       * abstraction would buy nothing against that — the provider's webhook is
       * already seconds behind the user's click.
       */
      const at = now();
      const subscription = await currentSubscription(
        subscriptions,
        uid,
        at,
        reconcile,
      );
      const plan = entitledPlan(subscription, at);
      const ended = allowanceEnded(subscription, at);

      return counters.withUsage<Reservation | null>(uid, (current) => {
        // Stamp the entitled plan onto the counter, so the stored record and the
        // enforced limit cannot disagree.
        const usage = { ...current, plan };

        /*
         * A ceiling below the plan's, decided in this same transaction so two
         * concurrent requests cannot both pass it — a guest's one import.
         */
        if (
          options.ceiling !== undefined &&
          usedOf(allowanceUsed(plan, usage), operation) >= options.ceiling
        ) {
          return { next: usage, value: null };
        }

        const decision = decideReservation(
          plan,
          {
            ...allowanceUsed(plan, usage),
            credit_balance: usage.credit_balance,
          },
          operation,
          { allowanceOpen: !ended, letterIncluded: options.letterIncluded },
        );
        if (!decision) return { next: usage, value: null };
        return {
          next: adjust(usage, decision.operation, decision.source, 1),
          value: { id: randomUUID(), owner_id: uid, ...decision },
        };
      });
    },

    async release(reservation: Reservation): Promise<void> {
      await counters.withUsage(reservation.owner_id, (current) => ({
        next: adjust(current, reservation.operation, reservation.source, -1),
        value: undefined,
      }));
    },
  };
}

/** The counter one unit of `operation` from `source` is kept in. */
const FIELD: Record<
  Exclude<ReservationSource, 'credit' | 'included'>,
  Record<MeteredOperation, keyof Usage>
> = {
  allowance: {
    run: 'count',
    source_addition: 'source_additions',
    translation: 'translations',
    assessment: 'assessments',
    cover_letter: 'cover_letters',
  },
  grant: {
    run: 'grant_count',
    source_addition: 'grant_source_additions',
    translation: 'grant_translations',
    assessment: 'grant_assessments',
    // No grant keeps letters of its own: Free's draw on its resumes.
    cover_letter: 'cover_letters',
  },
};

/**
 * Spend (`+1`) or refund (`-1`) one unit. A credit is spent by taking it from
 * the balance, so its sign is the other way round. An included letter draws
 * nothing here: it is kept on the run it belongs to. Nothing drops below zero.
 */
function adjust(
  usage: Usage,
  operation: MeteredOperation,
  source: ReservationSource,
  delta: 1 | -1,
): Usage {
  if (source === 'included') return usage;
  if (source === 'credit')
    return { ...usage, credit_balance: usage.credit_balance - delta };
  const field = FIELD[source][operation];
  return {
    ...usage,
    [field]: Math.max(0, ((usage[field] as number | undefined) ?? 0) + delta),
  };
}

/** The owner-facing subscription summary. Drops the provider reference. */
function toView(subscription: Subscription | null): SubscriptionView | null {
  if (!subscription) return null;
  return {
    status: subscription.status,
    /* How it is billed, not what is enforced — the meter never reads this. */
    term: subscription.term,
    current_period_end: subscription.current_period_end,
    cancel_at_period_end: subscription.cancel_at_period_end,
    pending_term: subscription.pending_term,
    payment_retry_at: subscription.payment_retry_at,
    revision: subscription.revision ?? 0,
    ...(subscription.provider === MANUAL_PROVIDER && { complimentary: true }),
  };
}

function isStale(subscription: Subscription | null, now: Date): boolean {
  if (!subscription?.current_period_end) return false;
  if (subscription.status === 'ended') return false;
  if (subscription.provider === MANUAL_PROVIDER) return false;
  const end = Date.parse(subscription.current_period_end);
  return Number.isFinite(end) && end < now.getTime();
}

/**
 * Owner-facing plan + remaining quota + credits + subscription.
 *
 * `reconcile` is optional and is how a missed provider notification stops being
 * permanent: when the stored subscription is past its period end, the provider is
 * consulted before answering. Left unwired (dev, tests, no payment config) the
 * view reports what is stored — the same code path minus the refresh, rather than
 * a second untested one.
 */
export function makeUsageView(
  counters: UsageCounters,
  subscriptions: SubscriptionStore,
  reconcile?: Reconcile,
  now: () => Date = () => new Date(),
) {
  return async (uid: string): Promise<UsageView> => {
    const at = now();
    const usage = await counters.read(uid);
    // Best-effort: a provider outage must not take down the account screen.
    const subscription = await currentSubscription(
      subscriptions,
      uid,
      at,
      reconcile,
    );

    const plan = entitledPlan(subscription, at);
    /* A cancelled plan's allowance, once over, has nothing left in it. */
    const ended = allowanceEnded(subscription, at);
    const left = (limit: number, used: number) =>
      ended ? 0 : Math.max(0, limit - used);
    /* A plan that sets no limit has no figure for what is left of it. */
    const leftOf = (limit: number | null, used: number) =>
      limit === null ? undefined : left(limit, used);
    const counted = allowanceUsed(plan, usage);
    const limit = planLimit(plan);
    const sourceLimit = planSourceAdditions(plan);
    const sourcesUsed = counted.source_additions;
    const translationLimit = planTranslations(plan);
    const translationsUsed = counted.translations;
    const assessmentLimit = planAssessments(plan);
    const assessmentsUsed = counted.assessments;
    return {
      plan,
      limit,
      used: counted.count,
      remaining: left(limit, counted.count),
      source_additions_limit: sourceLimit,
      source_additions_used: sourcesUsed,
      source_additions_remaining: leftOf(sourceLimit, sourcesUsed),
      translations_limit: translationLimit,
      translations_used: translationsUsed,
      translations_remaining: leftOf(translationLimit, translationsUsed),
      assessments_limit: assessmentLimit,
      assessments_used: assessmentsUsed,
      assessments_remaining: leftOf(assessmentLimit, assessmentsUsed),
      ...(unlimitedWork(plan).includes('cover_letter') && {
        cover_letters_limit: null,
        cover_letters_used: counted.cover_letters,
      }),
      period: usage.period,
      renews: planRenews(plan) && allowanceRenews(subscription),
      ...(ended && { allowance_ended: true }),
      credits: usage.credit_balance,
      subscription: toView(subscription),
    };
  };
}
