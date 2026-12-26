# pro-300-unlimited: tasks

## 0. Before building

- [ ] 0.1 Find what one graded assessment costs on Synapset and add it to `docs/unit-economics.md`
      §2. If 30 a day for 30 days costs more than $5, lower the daily assessment limit in design D3
      first. A paid run needs the owner's approval. (docs)

## 1. Catalog and rules (`libs/core`)

- [ ] 1.1 `PLANS`: Pro `limit` 300; `translations`, `source_additions` and `assessments` `null`; new
      `cover_letters` (`null` on Pro, `'shared'` on Free and Starter). `planTranslations` and
      `planSourceAdditions` return `number | null`; `planAllowance` reads `null` as no limit. (libs/core)
- [ ] 1.2 Pro terms: quarterly `{ per_month_cents: 1995, billed_cents: 5985 }`, annual
      `{ per_month_cents: 1695, billed_cents: 20340 }`, `price_cents` 1995. Monthly and the default
      term unchanged. Update the specs that state the old amounts. (libs/core)
- [ ] 1.3 `CREDITS.bands`: 10 → 50, 25 → 40, 60 → 30 cents. Check the capped ranges (20–24, 45–59),
      that amounts never fall as quantity grows, and the break-even with Pro (100, 67, 43). Replace the
      "minimum costs more than $5" test with one that the smallest purchase clears its fee. (libs/core)
- [ ] 1.4 The daily safety limits as catalog data, read by both the limiter and the copy. (libs/core)
- [ ] 1.5 The `cover_letter` operation in `decideReservation` and `availability`, in the order of
      design D4, with its counter in `Usage` and the reservation source for "included with its
      credit". Tests: Pro, Free, a cancelled plan, credit-funded run. (libs/core)
- [ ] 1.6 `UsageViewSchema`: nullable limits for translations and career profile additions. (libs/core)
- [ ] 1.7 Taglines, inclusions and credit lines from design D7, figures from the catalog. (libs/core)
- [ ] 1.8 Replace the word-list check with the rule in design D6. (libs/core)

## 2. API (`apps/api`)

- [ ] 2.1 The meter: count unlimited work, limit nothing, refund the right source. (apps/api)
- [ ] 2.2 `cover-letters.ts`: both routes reserve `cover_letter`. The first letter of a credit-funded
      run is claimed on the run atomically and given back on failure. Tests: a credit buys a resume
      and one letter; two requests at once get one free letter; a failed letter gives it back. (apps/api)
- [ ] 2.3 `rate-limit.ts`: a daily window; new work `cover_letter` and `translate`; a daily limit for
      `source_add` and `assessment_grade`. Call it before the reservation on the letter, translation,
      career profile and import routes. A saved translation is not counted. (apps/api)
- [ ] 2.4 `GET /usage` reports `null` limits. Update `apps/api/README.md`. (apps/api)
- [ ] 2.5 Checkout refuses a provider price that differs from the new terms, and a payment of the
      earlier $71.85 or $239.40 keeps its recorded term. Update the PayPal specs. (apps/api)

## 3. App (`apps/web`)

- [ ] 3.1 `en.json`, `es.json` and `core-text.ts`: design D7's lines and taglines. (apps/web)
- [ ] 3.2 Plans and checkout: the unlimited note beside Pro's list, credit bands and "from" price.
      (apps/web)
- [ ] 3.3 Cover letters use the `cover_letter` availability: open on Pro when the resumes are used.
      The gate says what keeps working. `TailorWizard` keeps `run`. (apps/web)
- [ ] 3.4 No remaining count for unlimited work (`TranslateMenu`, account screen). A `429` says when
      to try again and never offers a plan. (apps/web)
- [ ] 3.5 Update the specs that state 100 or the old prices, then run
      `pnpm exec tsc -b apps/web/tsconfig.spec.json`. (apps/web)

## 4. Marketing (`apps/marketing`)

- [ ] 4.1 Pricing section: heading, cards, the unlimited note, the credit bands and structured data,
      both languages. (apps/marketing)
- [ ] 4.2 FAQ, both languages: what "unlimited" means, what happens after 300 resumes, and what a
      credit includes. (apps/marketing)
- [ ] 4.3 `terms/` and `es/terminos/`: the 300, the daily safety limits and their purpose, and what a
      credit includes. Correct two lines that are out of date: "Billing is not currently enabled", and
      that exporting is the same on every plan (Free's files carry a watermark). (apps/marketing)
- [ ] 4.4 Look at the pricing section and the plans page on a phone and a desktop, in both languages
      and both themes. (apps/marketing, apps/web)

## 5. Close

- [ ] 5.1 `docs/unit-economics.md`: §2, §3 and §6 with the new limits, prices and real run costs. (docs)
- [ ] 5.2 `pnpm nx run-many -t test,typecheck,lint -p core agents api web marketing` and
      `pnpm nx format:check`. (workspace)

## 6. Release

- [ ] 6.1 **Gate.** #180 to #182 are live in production and at least 10 real tailored resumes average
      **under 2 cents**, from the `[usage]` logs. Do not release otherwise. (apps/api)
- [ ] 6.2 With the production PayPal credentials, run `sync-payment-plans.ts --dry-run` and read it,
      then `pnpm nx run api:sync-payment-plans`: quarterly $59.85, annual $203.40, and their
      referral plans. The owner runs it, just before the deploy. (apps/api)
- [ ] 6.3 Deploy the API and web app together, then marketing. (workspace)
- [ ] 6.4 In production: the plans page, checkout totals for each term, a purchase of 10, 22 and 60 credits against design D5, and a
      resume with its letter on one credit. The owner makes the payments. (workspace)
- [ ] 6.5 Two weeks later: read the average cost, how often the fallback ran, and use of the unlimited
      features. Record it in `docs/unit-economics.md`. (docs)
