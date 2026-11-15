# menu-referral

## Why

The menu stacked three uppercase section headings and two dividers over six links, named the resume
library "Documents" beside "Cover letters", and put the job search first,
though the app opens on Documents. Resume and job-search tools draw their menus as a short flat
list: Kickresume keeps resumes and cover letters under one "My Documents" entry, Huntr hangs
documents off its job tracker, and Teal gives one entry per tool. A referral program is planned.
Its entry point and page come first, so the program has a place before it has its features.

## What Changes

- **Three groups, Documents first, every row a link:**
  - **Documents**: Resumes and Cover letters.
  - **Job search**: Applications and Calendar.
  - **Your career**: Career profile and Assessments.
- **Group headings are quiet labels**, sentence case rather than uppercase, with no dividers.
  They are not buttons: six destinations need no disclosure, a heading that only toggles reads
  as a page that does not open, and an always-open menu keeps every destination one click away
  with no state to remember.
- **Collapsed rail:** the headings fade but keep their space, so the six icons stay grouped.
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

None. The menu's destinations are unchanged apart from the new page; Calendar stays under Job
search, as `interview-schedule` requires; and `app-shell` already
requires that the menu links only to pages that exist.

## Impact

- `apps/web`: `shell/Sidebar.tsx`, `shell/AppShell.tsx` (route), `routes/Referral.tsx`,
  `messages/{en,es}.json`, and two shell tests that named the library link (now "Resumes").
- **No API, data, model or PII change.**
