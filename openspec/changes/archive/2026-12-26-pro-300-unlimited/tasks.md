# pro-300-unlimited: tasks

## 0. Before building

- [ ] 0.1 **Owner, before release:** read the recorded cost of Synapset's pool fills (`llm.generation` events) and replace the
      estimate of 1 cent for a new test in design D2 and `docs/unit-economics.md` §2. No paid run is
      needed. Above 2 cents, lower the daily assessment limit first. Building does not wait for this;
      the release does (6.1). (docs)

## 1. Catalog and rules (`libs/core`)

- [x] 1.1 `PLANS`: Pro `limit` 300; `translations`, `source_additions` and `assessments` `null`; new
      `cover_letters` (`null` on Pro, `'shared'` on Free and Starter). `planTranslations` and
      `planSourceAdditions` return `number | null`; `planAllowance` reads `null` as no limit. (libs/core)
- [x] 1.2 No daily limit in `libs/core`: remove `DAILY_SAFETY_LIMITS` and the unlimited note if they were added.
      (libs/core)
- [x] 1.3 The `cover_letter` operation in `decideReservation` and `availability` (design D4), with its counter in `Usage` and a reservation source for "included with its credit". Tests: Pro, Free, a cancelled plan, a credit-funded run. (libs/core)
- [x] 1.4 `UsageViewSchema`: nullable limits for translations and career profile additions. (libs/core)
- [x] 1.5 Pro's tagline and inclusions from design D5, figures from the catalog. (libs/core)
- [x] 1.6 The reset date worked out from the usage view's period, and the "running low" rule: a tenth of
      the allowance, never less than one. (libs/core)
- [x] 1.7 Replace the word-list check with the rule in design D8. (libs/core)

## 2. API (`apps/api`)

- [x] 2.1 The meter: count unlimited work, limit nothing, refund the right source. (apps/api)
- [x] 2.2 `rate-limit.ts`: a daily window; new work `cover_letter` and `translate`; a daily limit for
      `source_add`, `assessment_grade` and `rewrite`: 25, 40 for cover letters and 10 for assessments, kept in this file
      and in the environment only. The first writing of a run is not counted by the day, and making
      resumes has no daily limit. Tests: a 26th rewrite is refused; a 26th new resume in a day is not. List every
      route that calls a model and confirm that each has an allowance or a daily limit. Call it before the reservation on the letter, translation,
      career profile and import routes. A saved translation is not counted. (apps/api)
- [x] 2.3 `GET /usage` reports `null` limits. Update `apps/api/README.md`. (apps/api)
- [x] 2.4 `cover-letters.ts`: both routes reserve `cover_letter`. The first letter of a credit-funded run is
      claimed on the run atomically and given back on failure. Tests: Pro writes a letter with no resumes
      left; one credit buys a resume and its letter; two requests at once get one free letter; a failed
      letter gives back what it drew; Free pays for a letter as today. (apps/api)

## 3. App (`apps/web`)

- [x] 3.1 `en.json`, `es.json` and `core-text.ts`: design D5's lines and tagline. (apps/web)
- [x] 3.2 Plans and checkout: Pro's list with no note about limits. Remove `plan_unlimited_note` if it was added. (apps/web)
- [x] 3.3 Cover letters use the `cover_letter` availability: open on Pro when the resumes are used.
      It is also open, with no credits left, for a credit-funded resume whose letter is unused. The gate says what keeps working. `TailorWizard` keeps `run`. (apps/web)
- [x] 3.4 No remaining count for unlimited work (`TranslateMenu`, account screen). A `429` shows design D5's friendly message: when to
      try again, no figure, no plan. (apps/web)
- [x] 3.5 `PlanChip` and `BillingSection`: resumes left of 300, the reset date, the amber rule and the
      unlimited list, from the catalog, in both languages. (apps/web)
- [x] 3.6 Walk design D6's two tables on Pro and on Free: every feature and every surface. (apps/web)
- [x] 3.7 Update the specs that state 100, then run
      `pnpm exec tsc -b apps/web/tsconfig.spec.json`. (apps/web)

## 4. Marketing (`apps/marketing`)

- [x] 4.1 Pricing section: Pro's card, with no note about limits, both languages. Prices and structured data do not change. (apps/marketing)
- [x] 4.2 FAQ, both languages: what Pro includes without a monthly limit, and what happens after 300 resumes. No daily
      limit is stated or denied. (apps/marketing)
- [x] 4.3 `terms/` and `es/terminos/`: the 300, and the general clause on scripted or shared accounts (design D3), with no figures. Correct two lines that are out of date: "Billing is not currently enabled", and
      that exporting is the same on every plan (Free's files carry a watermark). (apps/marketing)
- [x] 4.4 Look at the pricing section and the plans page on a phone and a desktop, in both languages
      and both themes. (apps/marketing, apps/web)
      Done on 2026-12-26 in a browser, with a simulated Pro account for the sidebar and account screen. The
      marketing site has one theme. It found one untranslated word in the Spanish checkout, now fixed.

## 5. Close

- [x] 5.1 `docs/unit-economics.md`: §2 and §3 with the new limits and real run costs. (docs)
- [x] 5.2 Search the built web bundle and marketing pages: no daily limit figure or name is in them. (workspace)
- [x] 5.3 `pnpm nx run-many -t test,typecheck,lint -p core agents api web marketing` and
      `pnpm nx format:check`. (workspace)

## 6. Release

These happen at and after the release, and are kept in `docs/release-pro-300.md`.

- [ ] 6.1 **Owner. Gate.** #180 to #182 are live in production and at least 10 real tailored resumes average
      **under 2 cents**, from the `[usage]` logs, and task 0.1 has confirmed the assessment cost. Do not release otherwise. (apps/api)
- [ ] 6.2 **Owner:** deploy the API and web app together, then marketing. (workspace)
- [ ] 6.3 **Owner:** in production, in both languages: the pricing section, plans page, checkout, sidebar and account screen show 300 and what is unlimited, with today's prices. A resume and its letter use one credit; the owner makes the purchase. (workspace)
- [ ] 6.4 **Owner:** two weeks later: read the average cost, how often the fallback ran, use of the unlimited
      features, and how many accounts were refused by a daily limit. Record it in `docs/unit-economics.md`. (docs)
