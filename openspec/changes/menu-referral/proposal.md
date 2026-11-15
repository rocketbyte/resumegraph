# menu-referral

## Why

The menu put the job search first, though the app opens on Documents, and spent height on a rule
between groups that their labels already separate. A referral program is planned. Its entry
point and page come first, so the program has a place before it has its features.

## What Changes

- **Order:** Workspace (Documents, Cover letters) first, where the app opens; then Job search
  (Applications, Calendar); then Your career (Career profile, Assessments).
- **Space:** no rule between groups, and the header, labels and rows are tighter. The look is
  otherwise unchanged.
- **Referral:** a row at the foot of the menu, just above the plan and the account, opening
  `/referral`. The page explains the program and says codes are coming soon. Nothing is
  generated, stored or charged yet.

## Later (decided, not built): the referral program

- A member generates a referral code. A new member who uses it gets a discount on a paid plan;
  the discount itself is still to be decided.
- The referrer earns a **cash commission: a percentage of what the referred member actually
  paid**, in USD.
- Earnings are **tracked only**: pending, then confirmed after a refund window, and shown on the
  page. Payouts are made manually for now; automating them is a later change.
- The referrer sees each referred member as a **masked identity**: first name and last initial,
  the date they joined, and their status (signed up / paid / refunded) with its earning. Never an
  email. The PII retention and deletion impact will be stated in that change's proposal.

## Capabilities

None. The menu's destinations are unchanged apart from the new page, and `app-shell` already
requires that the menu links only to pages that exist.

## Impact

- `apps/web`: `shell/Sidebar.tsx`, `shell/AppShell.tsx` (route), `routes/Referral.tsx`,
  `messages/{en,es}.json`.
- **No API, data, model or PII change.**
