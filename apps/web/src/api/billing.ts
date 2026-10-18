import {
  PaymentDeclinedError,
  type BillingTerm,
  UnauthorizedError,
  type Checkout,
  type CheckoutItem,
  type PurchaseView,
  type UsageView,
} from '@resumegraph/core';
import {
  TooManyAttemptsError,
  BASE,
  ServiceBusyError,
  isBusy,
  authHeaders,
  jsonRequest,
  getJson,
} from './http.js';

/**
 * The server refused to open a checkout for this account (`409`), with the
 * reason it gave — e.g. the plan is already held. Retrying cannot succeed.
 */
export class CheckoutRefusedError extends Error {
  constructor(readonly code: string) {
    super(`checkout refused: ${code}`);
    this.name = 'CheckoutRefusedError';
  }
}

/**
 * Payments (#25). Checkout returns a provider URL the browser navigates to —
 * approval happens on the provider's own domain, so this app never sees a card
 * number and never becomes a processor of payment data.
 */
export interface BillingClient {
  checkout(item: CheckoutItem): Promise<Checkout>;
  /**
   * Applies an approved checkout on return; resolves with the fresh usage.
   * `change: 'term'` confirms a billing-term switch rather than a purchase.
   */
  confirm(
    reference: string,
    change?: 'term',
  ): Promise<{ applied: boolean; usage: UsageView }>;
  /**
   * Moves the held subscription onto another term. Answers with the provider's
   * approval page, or — when no approval is needed — the already-updated usage.
   */
  switchTerm(
    term: BillingTerm,
  ): Promise<{ approval_url?: string; usage?: UsageView }>;
  cancel(): Promise<{ usage: UsageView }>;
  listPurchases(): Promise<PurchaseView[]>;
}

export function createBillingClient(): BillingClient {
  return {
    checkout: async (item) => {
      const res = await fetch(`${BASE}/billing/checkout`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify({ item }),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 409) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new CheckoutRefusedError(body?.error ?? 'conflict');
      }
      if (await isBusy(res)) throw new ServiceBusyError();
      if (res.status === 429) throw new TooManyAttemptsError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as Checkout;
    },
    confirm: async (reference, change) => {
      const res = await fetch(`${BASE}/billing/confirm`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify(change ? { reference, change } : { reference }),
      });
      if (res.status === 401) throw new UnauthorizedError();
      // The funding source was refused; the caller offers another one.
      if (res.status === 402) throw new PaymentDeclinedError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as { applied: boolean; usage: UsageView };
    },
    switchTerm: (term) =>
      jsonRequest<{ approval_url?: string; usage?: UsageView }>(
        '/billing/switch',
        { term },
      ),
    cancel: () => jsonRequest<{ usage: UsageView }>('/billing/cancel', {}),
    listPurchases: async () =>
      (await getJson<{ purchases: PurchaseView[] }>('/billing/purchases'))
        .purchases,
  };
}
