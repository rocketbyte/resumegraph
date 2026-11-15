# app-menu-wizard-style

## Why

The app's menu was the last surface still drawn in the older style. It was a white card floating
inside a frame, with its own logo tile. Its groups were split by a label and a rule that said the
same thing, and a grey box sat around the collapse button. The plan's ring showed what had been
used, so an allowance nobody had touched looked empty. The wizard (#152) and the guest pages
(#158) are drawn flat on the page's ground with one card where a card is needed, and the menu
now follows them.

## What Changes

- The rail sits on the page's ground behind a hairline edge, as do the phone drawer and the
  collapsed icon rail (`--sidebar` is the ground).
- The header is the wizard's: `DocumentMark` and the product's name; the collapse control is a
  quiet icon with no box.
- Groups are set apart by space alone. The current page is a white row with an accent icon.
- **Tailor to a job heads the rail** as one full-width button, like the wizard's one main button;
  collapsed, it keeps its icon. The floating corner button (#138) is removed, so the action has one
  place, including in the phone's drawer.
- **Two groups instead of three:** Documents, Applications and Calendar first, without a heading;
  then "Your career": Career profile, Assessments, Cover letters. The uppercase headings go.
- The plan and the person are one card, divided, like the wizard's choice card. The plan is one
  line: its name and what is left, a thin bar of what is left, and Upgrade as a link. Collapsed,
  a ring shows what is left. The account row shows the name; the email is in the menu it opens.

## Capabilities

None introduced. `app-shell` already lists Tailor to Job among the sidebar's links, which this
restores. `interview-schedule` (#126, not archived) named Calendar's group as "Job search"; that
sentence is amended in place. The destinations, the collapse behaviour and the plan popover are
unchanged.

## Impact

- `apps/web`: `shell/Sidebar.tsx`, `shell/PlanChip.tsx`, `shell/AccountMenu.tsx`,
  `shell/AppShell.tsx` (`shell/TailorButton.tsx` removed), `components/EmptyState.tsx` and its three
  callers (the `tailors` flag only hid the floating button), `theme.css`, `messages/{en,es}.json`.
- **No API, data, model or PII change.**
