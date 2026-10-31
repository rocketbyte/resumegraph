import { randomUUID } from 'node:crypto';
import {
  allowanceUsed,
  decideReservation,
  entitledPlan,
  MANUAL_PROVIDER,
  planAssessments,
  planLimit,
  planSourceAdditions,
  planTranslations,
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
 * - `release`: atomically refund to whichever bucket the reservation drew from.
 *
 * There is no `commit`. It existed only to report a metered run to Stripe; the
 * product sells allowances and credits in advance, so a finished run generates
 * nothing to report. A reservation is spent unless it is released.
 */

export function createMeter(
  counters: UsageCounters,
  subscriptions: SubscriptionStore,
  now: () => Date = () => new Date(),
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
      const plan = entitledPlan(await subscriptions.get(uid), now());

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
          usedFor(allowanceUsed(plan, usage), operation) >= options.ceiling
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
        );
        if (!decision) return { next: usage, value: null };
        return {
          next: adjust(usage, operation, decision.source, 1),
          value: {
            id: randomUUID(),
            owner_id: uid,
            operation,
            source: decision.source,
          },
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
function usedFor(
  used: ReturnType<typeof allowanceUsed>,
  operation: MeteredOperation,
): number {
  if (operation === 'run') return used.count;
  if (operation === 'assessment') return used.assessments;
  return operation === 'translation'
    ? used.translations
    : used.source_additions;
}

const FIELD: Record<
  Exclude<ReservationSource, 'credit'>,
  Record<MeteredOperation, keyof Usage>
> = {
  allowance: {
    run: 'count',
    source_addition: 'source_additions',
    translation: 'translations',
    assessment: 'assessments',
  },
  grant: {
    run: 'grant_count',
    source_addition: 'grant_source_additions',
    translation: 'grant_translations',
    assessment: 'grant_assessments',
  },
};

/**
 * Spend (`+1`) or refund (`-1`) one unit. A credit is spent by taking it from
 * the balance, so its sign is the other way round. Nothing drops below zero.
 */
function adjust(
  usage: Usage,
  operation: MeteredOperation,
  source: ReservationSource,
  delta: 1 | -1,
): Usage {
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
  reconcile?: (subscription: Subscription) => Promise<Subscription | null>,
  now: () => Date = () => new Date(),
) {
  return async (uid: string): Promise<UsageView> => {
    const usage = await counters.read(uid);
    let subscription = await subscriptions.get(uid);

    if (reconcile && subscription && isStale(subscription, now())) {
      // Best-effort: a provider outage must not take down the account screen.
      subscription = await reconcile(subscription).catch(() => subscription);
    }

    const plan = entitledPlan(subscription, now());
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
      remaining: Math.max(0, limit - counted.count),
      source_additions_limit: sourceLimit,
      source_additions_used: sourcesUsed,
      source_additions_remaining: Math.max(0, sourceLimit - sourcesUsed),
      translations_limit: translationLimit,
      translations_used: translationsUsed,
      translations_remaining: Math.max(0, translationLimit - translationsUsed),
      assessments_limit: assessmentLimit,
      assessments_used: assessmentsUsed,
      ...(assessmentLimit !== null && {
        assessments_remaining: Math.max(0, assessmentLimit - assessmentsUsed),
      }),
      period: usage.period,
      credits: usage.credit_balance,
      subscription: toView(subscription),
    };
  };
}
