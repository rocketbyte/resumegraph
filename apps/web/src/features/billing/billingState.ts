import { createContext, useCallback, useContext, useMemo } from 'react';
import {
  availability,
  type Availability,
  type BillingTerm,
  type Checkout,
  type CheckoutItem,
  type MeteredOperation,
  type PurchaseView,
  type UsageView,
} from '@resumegraph/core';

/*
 * The context lives apart from its provider so editing BillingProvider.tsx in
 * dev does not recreate it: hot reload would leave mounted readers on a context
 * no provider supplies (RESUME-GRAPH-WEB-1T).
 */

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

export const BillingContext = createContext<BillingContextValue | null>(null);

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
