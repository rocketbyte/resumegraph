import { z } from 'zod';
import { PACKS, PackIdSchema, PLANS, PlanIdSchema } from './plans.js';

/**
 * A completed purchase.
 *
 * Records what was bought, for how much, and when. It records NO payment
 * instrument, payer name, or payer contact detail — the provider holds the
 * instrument and the identity, the buyer approves on the provider's own domain,
 * and this system never becomes a processor of payment data.
 *
 * `provider_reference` is an opaque provider id, kept for support and refund
 * lookups. It MUST NOT be attached to observability spans and MUST NOT leave the
 * API: it is a pseudonymous identifier tied to a person. `PurchaseView` is the
 * shape the owner sees.
 */
export const PurchaseSchema = z.object({
  id: z.string().min(1),
  owner_id: z.string().min(1),
  item: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('subscription'), plan: PlanIdSchema }),
    z.object({ kind: z.literal('one_time'), pack: PackIdSchema }),
  ]),
  amount_cents: z.int().min(0),
  currency: z.string(),
  status: z.enum(['completed', 'refunded']),
  provider: z.string(),
  provider_reference: z.string(),
  created_at: z.string(),
});
export type Purchase = z.infer<typeof PurchaseSchema>;

/** The owner-facing purchase row — no provider reference, no owner id echoed back. */
export const PurchaseViewSchema = PurchaseSchema.omit({
  owner_id: true,
  provider: true,
  provider_reference: true,
});
export type PurchaseView = z.infer<typeof PurchaseViewSchema>;

/**
 * A purchase's human label, read from the catalog rather than stored as copy, so
 * a renamed plan renames its past purchases too instead of leaving history
 * quoting a name the product no longer uses.
 */
export function purchaseItemLabel(item: Purchase['item']): string {
  return item.kind === 'subscription'
    ? `${PLANS[item.plan].name} subscription`
    : PACKS[item.pack].name;
}
