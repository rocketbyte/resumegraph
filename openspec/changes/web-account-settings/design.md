# Design: web-account-settings

## Context

`auth-accounts` (#7) created the profile document and `GET /me`; `usage-metering-billing` (#8)
gave every user a plan and `GET /usage`; `web-app-shell` (#16) put both on a read-only Preferences
screen. The reference design for Account Settings asks for three things on top of that: a name the
user controls, a plan card that states price and inclusions, and a payment section.

Two of the three are ours to build now. The third is a provider integration — **PayPal**, chosen
for subscriptions and one-time payments — and this change's job is to leave a truthful, obvious
seam for it rather than to fake it.

## Goals / Non-Goals

**Goals**

- A name on the account, editable, and used wherever the app addresses the person.
- A plan card that answers "what do I get" and "what does it cost" from one source of truth.
- A payment section that is honestly empty rather than decoratively fake.

**Non-Goals**

- PayPal (or any provider), plan switching, invoices, cancellation.
- Avatar upload, email change, password/MFA management.

## Names on the profile

`UserProfileSchema` gains `first_name?` and `last_name?`, both `@pii`, both capped at 60
characters. They are optional forever: an account created by a Google sign-in has an email long
before it has a name the user typed, and nothing in the product may require one.

```
PATCH /me { first_name?, last_name? }  →  the updated UserProfile
```

The request schema accepts **only** those two fields — `uid`, `email`, and `created_at` are
server-owned, and a client that sends them is rejected rather than silently obeyed (`strict()`).
Values are trimmed; an empty string clears the field rather than storing `""`, so "clear my last
name" is expressible without a separate delete verb.

`displayName()` then prefers the typed name and falls back to the email local-part exactly as it
does today, so the sidebar, top bar, and account menu improve without any of them changing.

## Plan catalog

`PLAN_LIMITS` becomes a fuller catalog in the same file — still data, still framework-free:

```ts
PLANS: Record<
  PlanId,
  {
    name: string; // "Free" | "Pro"
    price_cents: number; // 0 | 1900
    currency: 'USD';
    cadence: 'month';
    limit: number; // the existing run cap — one source, not two
    includes: string[]; // what the plan actually gives you
  }
>;
```

`planLimit()` keeps working, now reading `PLANS[plan].limit`, so the meter is unaffected.

**The `includes` copy states only what the product does.** The reference design lists "Unlimited AI
Resumes", "Real-time Job Tracking", and "Priority Support"; none is true here — the cap is 100
runs, job tracking is unplanned, and there is no support tier to promise. A product whose central
claim is that it never invents experience cannot ship a plan card that invents features. The
entries are the real ones: a monthly tailored-resume count, grounded interview rewriting, cover
letters, and ATS-safe copy out.

Prices are display data. Nothing charges, and the catalog is where a price changes when PayPal
lands — not a hard-coded string in a component.

## The screen

```
Account Settings
Manage your personal information, subscription details, and account preferences.

┌── Profile Information ─────────────────────── Save Changes ─┐
│  First name [        ]   Last name [        ]               │
│  Email      [ ada@example.com ]  (read-only, explained)     │
└─────────────────────────────────────────────────────────────┘
┌── CURRENT PLAN ───────────────┐ ┌── Payment ────────────────┐
│  Free — $0 / month            │ │  No payment method yet.   │
│  ✓ 3 tailored resumes / month │ │  Billing is not connected │
│  ✓ Grounded interview …       │ │  yet — every plan is free │
│  [====------] 1 of 3 used     │ │  while it is being set up.│
│  Change plan (disabled)       │ │                           │
└───────────────────────────────┘ └───────────────────────────┘
   Appearance · Session · Delete account   (unchanged)
```

- **Save Changes** sits in the card header, as in the reference. It is disabled until a field
  actually differs from the loaded profile, so the control's state answers "do I have unsaved
  work?" without a separate indicator.
- Saving reports success and failure inline (`role="status"` / `role="alert"`), and the saved
  profile is lifted to the shell so the sidebar name updates in the same tick — a name that
  updates in one place and not the other reads as a bug.
- The **email field is rendered but disabled**, with the reason stated next to it. Showing it
  read-only is honest; omitting it would make the card look like it lost a field from the design.
- **Change plan** and the payment section are disabled with plain text about billing not being
  connected. They are not hidden: the design's shape is the roadmap, and an explicitly disabled
  control is information, while a button that does nothing is a lie.
- The **quota meter** reuses the plan card's existing usage data (`used`/`limit`), so the number a
  user sees here matches the sidebar's plan chip exactly.

## Alternatives considered

- **Name split into one `full_name` field.** Rejected: the design asks for two, and two is what a
  greeting ("Hi Ada") and a document header need separately. Splitting a single string on
  whitespace guesses wrong for compound surnames.
- **Deriving names from the Firebase `displayName`.** Rejected as the source of truth: it exists
  only for Google sign-ins and is not editable in our app. It could seed the field later.
- **Hiding the payment section until PayPal lands.** Rejected: users ask where billing is, and a
  visible "not connected yet" answers it once instead of in support.
- **Putting prices in the component.** Rejected: two sources of truth for money is how a price
  changes in one place and not the other.

## Risks

- **Stale profile after save**: the shell holds the profile, so the save handler must return the
  updated record and the shell must adopt it. Covered by a test asserting the sidebar name changes
  after a save, not just the form.
- **Catalog drift**: `includes` copy can outlive the features it names. It sits beside the limits
  it describes, in the file a plan change already has to touch.
