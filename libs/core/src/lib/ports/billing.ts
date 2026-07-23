/**
 * Reports metered usage to the billing provider. Implemented by a Stripe adapter
 * (SDK only in the adapter); a no-op default keeps dev/offline open.
 */
export interface BillingPort {
  reportUsage(uid: string, quantity: number): Promise<void>;
}
