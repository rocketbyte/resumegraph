import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  availability,
  UnauthorizedError,
  type Availability,
  type BillingTerm,
  type Checkout,
  type CheckoutItem,
  type MeteredOperation,
  type PurchaseView,
  type UsageView,
} from '@resumegraph/core';
import type { AccountClient, BillingClient } from '../../api.js';

/**
 * The account's billing state, held once for the whole app.
 *
 * Every screen reads the same cached view — the rail's plan chip, the plan
 * cards, the billing section and every AI action's availability — so a change
 * lands everywhere at once and no screen refetches what another already has.
 *
 * How it stays current without a push channel:
 *
 * - a billing response (confirm, switch, cancel) REPLACES the cached view, so
 *   the action's own result needs no second request;
 * - after the user acts at the provider, the view is polled briefly
 *   (`settle`), because the provider's notification lands seconds later;
 * - otherwise it refetches on focus and reconnect, and every few minutes while
 *   visible, which is how a renewal or a failed payment reaches an open tab.
 */

export const billingKeys = {
  usage: ['billing', 'usage'] as const,
  purchases: ['billing', 'purchases'] as const,
};

const SETTLE_MS = 60_000;
const SETTLE_POLL_MS = 2_000;
const IDLE_POLL_MS = 5 * 60_000;

export interface BillingContextValue {
  usage: UsageView | null;
  usageError: boolean;
  purchases: PurchaseView[];
  /** True while polling for a provider change the user just made. */
  settling: boolean;
  refresh: () => Promise<void>;
  /** Poll until the view's revision moves, or the settle window closes. */
  settle: () => void;
  checkout: (item: CheckoutItem) => Promise<Checkout>;
  /** Resolves with whether the provider reported a completed change. */
  confirm: (reference: string, change?: 'term') => Promise<boolean>;
  switchTerm: (term: BillingTerm) => Promise<void>;
  cancel: () => Promise<void>;
}

const BillingContext = createContext<BillingContextValue | null>(null);

export interface BillingProviderProps {
  accountClient: AccountClient;
  billingClient: BillingClient;
  onUnauthorized?: () => void;
  /** Injectable for tests. */
  queryClient?: QueryClient;
  children: ReactNode;
}

export function BillingProvider({
  queryClient,
  ...props
}: BillingProviderProps) {
  const [client] = useState(
    () =>
      queryClient ??
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: true,
            refetchOnReconnect: true,
            // The screens offer their own retry; a silent one only delays it.
            retry: false,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <BillingState {...props} />
    </QueryClientProvider>
  );
}

function BillingState({
  accountClient,
  billingClient,
  onUnauthorized,
  children,
}: Omit<BillingProviderProps, 'queryClient'>) {
  const queries = useQueryClient();
  const [settleFrom, setSettleFrom] = useState<{
    until: number;
    revision: number | undefined;
  } | null>(null);

  const usageQuery = useQuery({
    queryKey: billingKeys.usage,
    queryFn: () => accountClient.getUsage(),
    refetchInterval: () =>
      settleFrom && Date.now() < settleFrom.until
        ? SETTLE_POLL_MS
        : IDLE_POLL_MS,
    refetchIntervalInBackground: false,
  });

  const purchasesQuery = useQuery({
    queryKey: billingKeys.purchases,
    queryFn: () => billingClient.listPurchases(),
  });

  const usage = usageQuery.data ?? null;
  const revision = usage?.subscription?.revision;

  useEffect(() => {
    if (usageQuery.error instanceof UnauthorizedError) onUnauthorized?.();
  }, [usageQuery.error, onUnauthorized]);

  /* Done settling once the change is visible, or the window closes. */
  useEffect(() => {
    if (!settleFrom) return;
    if (revision !== settleFrom.revision) {
      setSettleFrom(null);
      return;
    }
    const left = settleFrom.until - Date.now();
    const timer = setTimeout(() => setSettleFrom(null), Math.max(0, left));
    return () => clearTimeout(timer);
  }, [settleFrom, revision]);

  /* A new revision can mean a renewal was recorded — history follows it. */
  const seenRevision = useRef(revision);
  useEffect(() => {
    if (seenRevision.current === revision) return;
    const first = seenRevision.current === undefined;
    seenRevision.current = revision;
    if (!first) {
      void queries.invalidateQueries({ queryKey: billingKeys.purchases });
    }
  }, [revision, queries]);

  const setUsage = useCallback(
    (fresh: UsageView) => queries.setQueryData(billingKeys.usage, fresh),
    [queries],
  );

  const settle = useCallback(() => {
    const current = queries.getQueryData<UsageView>(billingKeys.usage);
    setSettleFrom({
      until: Date.now() + SETTLE_MS,
      revision: current?.subscription?.revision,
    });
    void queries.invalidateQueries({ queryKey: billingKeys.usage });
  }, [queries]);

  const refresh = useCallback(async () => {
    await queries.invalidateQueries({ queryKey: billingKeys.usage });
  }, [queries]);

  const checkout = useCallback(
    (item: CheckoutItem) => billingClient.checkout(item),
    [billingClient],
  );

  const confirm = useCallback(
    async (reference: string, change?: 'term') => {
      const { applied, usage: fresh } = await billingClient.confirm(
        reference,
        change,
      );
      setUsage(fresh);
      void queries.invalidateQueries({ queryKey: billingKeys.purchases });
      // The provider may still be finishing; its notification will say so.
      if (!applied) settle();
      return applied;
    },
    [billingClient, queries, setUsage, settle],
  );

  const switchTerm = useCallback(
    async (term: BillingTerm) => {
      const { approval_url, usage: fresh } =
        await billingClient.switchTerm(term);
      if (approval_url) {
        window.location.assign(approval_url);
        return;
      }
      if (fresh) setUsage(fresh);
    },
    [billingClient, setUsage],
  );

  const cancel = useCallback(async () => {
    setUsage((await billingClient.cancel()).usage);
  }, [billingClient, setUsage]);

  const value = useMemo<BillingContextValue>(
    () => ({
      usage,
      usageError: usageQuery.isError,
      purchases: purchasesQuery.data ?? [],
      settling: settleFrom !== null,
      refresh,
      settle,
      checkout,
      confirm,
      switchTerm,
      cancel,
    }),
    [
      usage,
      usageQuery.isError,
      purchasesQuery.data,
      settleFrom,
      refresh,
      settle,
      checkout,
      confirm,
      switchTerm,
      cancel,
    ],
  );

  return (
    <BillingContext.Provider value={value}>{children}</BillingContext.Provider>
  );
}

/** The billing state, or null outside a `BillingProvider`. */
export function useBilling(): BillingContextValue | null {
  return useContext(BillingContext);
}

/** The billing state, for a component that only ever renders inside one. */
export function useBillingState(): BillingContextValue {
  const billing = useContext(BillingContext);
  if (!billing) throw new Error('useBillingState outside a BillingProvider');
  return billing;
}

/**
 * Whether `operation` can start, by the same rule the meter enforces. Null
 * while unknown — outside a provider, or before usage has loaded — which a
 * caller treats as "let the server decide".
 */
export function useAvailability(
  operation: MeteredOperation,
): Availability | null {
  const usage = useBilling()?.usage;
  return useMemo(
    () => (usage ? availability(usage, operation) : null),
    [usage, operation],
  );
}

/** Re-read usage after an AI action spent (or refunded) an allowance. */
export function useRefreshUsage(): () => void {
  const billing = useBilling();
  return useCallback(() => void billing?.refresh(), [billing]);
}
