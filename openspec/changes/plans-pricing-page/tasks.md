## 1. The catalog (`libs/core`)

- [x] 1.1 `libs/core` — `PLANS.pro` gains a `terms` map: `monthly` 2995, `quarterly` 2295,
      `annual` 2095 (per-month cents), each with its interval and months-covered, and exactly one
      marked default (**quarterly**, `design.md` M3). **Not three plan ids** (`design.md` E1): the
      plan is what the meter enforces, the term is how it is paid for, and splitting them would
      triple the surface every `PlanId` consumer handles to express a fact none of them read.
- [x] 1.2 `libs/core` — the flag ships as `retired: true` rather than `sellable: false` (same
      meaning, stated in the direction the catalog reads: an entry is retired FROM sale).
      `starter` carries it; `free` stays non-purchasable as it already
      is. **Do not delete `starter` from `PLANS`** (`design.md` E3) — `planLimit('starter')` must
      keep resolving or grandfathered subscribers silently fall to the free allowance while their
      subscription keeps renewing. That is the whole bug this flag exists to prevent.
- [x] 1.3 `libs/core` — `isPurchasablePlan` answers **sellable**; `planLimit`,
      `planSourceAdditions`, `PLAN_LIMITS` and the grants keep answering for every entry including
      retired ones. Shipped as `offeredPlans()` beside `orderedPlans()` — it answers "what may a surface SHOW",
      which includes `free`, and `isPurchasablePlan` stays the narrower "what may be checked out".
- [x] 1.4 `libs/core` — `termSaving(plan, term)` → `{ billed_cents, saved_cents, saved_percent }`,
      derived against the monthly price over the same span; **no saving stored anywhere**
      (`design.md` E2). Returns nothing for a term that is not cheaper — a zero or negative
      "discount" must never reach a surface.
- [x] 1.5 `libs/core` — replace `PACKS` with `CREDITS`: `unit_price_cents: 39`, `min_quantity: 10`,
      `max_quantity`, and what one credit grants (one tailored resume **with** its cover letter).
      The minimum is catalog data because a provider's per-transaction fee exceeds a one-credit
      sale (`design.md` E5) — one number, enforced by every surface and the server.
- [x] 1.6 `libs/core` — `checkout-intent`: a subscription intent carries `{ plan, term }` and
      defaults the term when absent; a credit intent carries `{ quantity }`. Retired plan, unknown
      term, fractional / out-of-range / non-numeric quantity → **no selection**, never a clamp or a
      default. Never accept a price, amount, or total from the caller.
- [x] 1.7 `libs/core` — tests: the three savings equal $21.00/23.37% and $108.00/30.05% by
      arithmetic, not by literal; a retired plan is absent from sellable and still resolves a limit;
      allowance is identical across terms; quantity refusals; a client-supplied total is ignored.

## 2. Payments (`apps/api`)

- [x] 2.1 `apps/api` — `Subscription` records `term` beside `plan`. The meter reads `plan` and is
      **unchanged**. A record with no term reads as monthly — that is what it is, so no migration.
- [x] 2.2 `apps/api` — checkout accepts `{ plan, term }` or `{ quantity }`; the amount is computed
      server-side from the catalog. A total in the request body is a discount waiting to be typed
      by hand — ignore it even when it agrees.
- [x] 2.3 `apps/api` — the catalog-price check compares a subscription against **the term's billed
      amount over that term's interval** (`design.md` E7). Comparing an annual plan against a
      monthly price mismatches every time and would refuse every legitimate purchase.
- [x] 2.4 `apps/api` — PayPal plan-id config keyed by `(plan, term)`. Catalog still holds no
      provider identifier.
- [x] 2.5 `apps/api` — provisioning creates one provider plan per sellable plan **and term**;
      provisions nothing for a retired plan and **does not deactivate** the provider plan
      grandfathered subscribers still renew against.
- [x] 2.6 `apps/api` — purchase records state the term for a subscription and the quantity for
      credits, so a history line says what was actually received.
- [x] 2.7 `apps/api` — tests: term-aware price check; retired plan refused at checkout;
      grandfathered `starter` still metered at 30; quantity amount computed not accepted;
      provisioning idempotent across terms.

## 3. The page (`apps/web`)

- [~] 3.1 `apps/web` — `routes/Plans.tsx`, a **routed screen** at `/plans`. DONE. **Deleting
      `PlanDialog.tsx`** (plus `PlanDialog.spec.tsx` and the now-unused `PlanCard.tsx`) is
      OUTSTANDING — the files are unreferenced and no longer compile, and their removal was
      blocked by the sandbox. Until they are removed `web:test` fails on `PlanDialog.spec.tsx`
      and nothing else. Rather than flagging it off rather than flagging it off (`design.md` E8) — two surfaces presenting one
      catalog is precisely what #26 existed to prevent, and its single-sourcing reason is fully
      served by a page.
- [x] 3.2 `apps/web` — `AppShell`: route `/plans` as a section; remove the modal render, the
      `background` handling for it, and **the auto-checkout effect**. A URL must not be able to
      redirect somebody to a payment provider.
- [x] 3.3 `apps/web` — the cards come from `orderedSellablePlans()`, so "two cards" is what the
      catalog currently says rather than a hardcoded pair.
- [x] 3.4 `apps/web` — term tabs on the Pro card. Every tab states **per-month and billed amount
      together** (`design.md` M2) — the billed figure is adjacent readable text, never a
      de-emphasized footnote. Tabs are a real tablist: arrow-key navigation, `aria-selected`.
- [x] 3.5 `apps/web` — savings badge renders `termSaving`, in **money and percent**. No literal
      like the reference's "SAVE 41.03%" anywhere in the markup.
- [x] 3.6 `apps/web` — the On demand tab: slider **plus a paired numeric input**, keyboard
      stepping, `aria-valuetext` carrying the total. A slider alone means only steady-handed mouse
      users can buy 47 credits (`design.md`, Risks).
- [x] 3.7 `apps/web` — the calculator shows total and credits granted, recomputed from the catalog
      on every change; states what a credit grants, that credits follow the monthly allowance, and
      that they never expire; states the minimum where the buyer meets it rather than refusing
      silently.
- [x] 3.8 `apps/web` — **the break-even message** (`design.md` M5): above ~77/month, say Pro costs
      less and offer it. Name the volume and the period so the buyer can check it. Do **not**
      suppress the reverse case — below the line, on demand really is cheaper and the page must not
      claim otherwise.
- [x] 3.9 `apps/web` — `?plan=&term=` and `?credits=` **select only**. Invalid or retired values
      open the page with nothing selected and are not an error.
- [x] 3.10 `apps/web` — purchase controls: pending state, no double-submit, accessible names that
      say what is bought ("Subscribe to Pro, billed quarterly"), failure keeps the selection and
      states nothing was charged.
- [x] 3.11 `apps/web` — entitlements loading/failing: **still render the catalog** — prices do not
      depend on who is asking — assert no current plan, offer the retry.
- [x] 3.12 `apps/web` — soft rounded card styling from `libs/ui-tokens` + `primitives.css`. **No
      new dependency**; no second styling system (the standing rule from #49).
- [x] 3.13 `apps/web` — `BillingSection` links to the page; states the billed amount and interval;
      presents a grandfathered `starter` as current **without** implying it is a problem.
- [x] 3.14 `apps/web` — tests: two cards from the catalog; retired plan absent but shown as current
      for its holder; each tab's two figures; derived savings; calculator arithmetic; break-even
      both directions; address selects and never charges; keyboard operation of tabs and quantity;
      loading and failure states.

## 4. Marketing (`apps/marketing`)

- [x] 4.1 `apps/marketing` — sellable plans only, default term priced, other terms acknowledged
      rather than hidden.
- [x] 4.2 `apps/marketing` — credits stated as unit price + grant, linking to the page. **No
      calculator**: the page is statically rendered and cannot compute, and a control that looks
      live and is not is worse than a sentence (`design.md`, Risks).
- [x] 4.3 `apps/marketing` — savings rendered from `termSaving`; CTA destinations carry a catalog
      entry and no identity, amount, or tracking parameter.
- [x] 4.4 `apps/marketing` — tests: no retired plan advertised; figures match the catalog; every
      CTA resolves to the page.

## 5. Close-out

- [x] 5.1 `openspec validate plans-pricing-page --strict` passes.
- [~] 5.2 `lint` passes for all four. `test` passes for `core` (316), `api` (223) and
      `marketing` (35); `web` is 427 passed with the only failures in the dead
      `PlanDialog.spec.tsx` — see 3.1.
- [x] 5.3 Confirm **no new dependency**, and that no price, saving, or total appears as a literal
      in any surface — grep for the numbers.
- [x] 5.4 Confirm a grandfathered `starter` account: still metered at 30, still billed, shown as
      current, absent from the page's offers, and its provider plan still active.
- [ ] 5.5 **Needs a person.** Read the finished page as a buyer who has not read this spec: is the
      billed amount as legible as the per-month figure, is the default term defensible, and does
      the break-even message read as helpful rather than as a sales tactic? Every one of those has
      an assertion that the words appear, and none can tell you whether they are the right words.

## Notes

- **2.5 provisioning** — the decision (one provider plan per sellable plan and term; a retired
  plan skipped and never deactivated) was extracted to `apps/api/src/dev/provisioning.ts` so it
  could be asserted. The command itself still runs on import, deliberately: provisioning must
  never be a side effect of a cold start.
- **3.13** — `SubscriptionView` gained `term`, so the account screen can state the amount that
  reaches a statement. The meter still reads only `plan`.
