# guest-pages-wizard-style

## Why

A guest who finished the wizard and pressed "Open my resume" landed on a page that looked broken:
a brand-blue bar with an unreadable white button (Download, white on white) and no visible title,
the resume pushed left by a side reservation applied twice, a floating bar over the resume, and a
"Keep this experience" card telling the guest they had reached a career-profile limit — a limit
they never had, because a guest has no career profile. The start page (`/try/start`) used a third
look of its own. Both pages are the guest's first and last impression of the product.

## What Changes

- The guest layout gets the wizard's header: the product's mark and name on the left; Tailor to a
  job, New resume and Save my resume on the right. It sits above the page, so it never covers the
  resume; the floating bar and the blue preview header are removed.
- The guest preview presents the resume the way the wizard presents a step: a centred heading, the
  job line under it, Download and Edit centred below, and the resume centred in the space beside
  the pinned column.
- For a guest, the career-profile card is replaced by an account card ("Keep this resume" →
  Create free account), which opens the guest sign-up.
- The start page is drawn as the wizard's first step: the same header, one card of choices
  (tailor, recommended and chosen; or blank) and one Continue button.
- The wizard's choice row becomes `SceneChoice`, shared by the wizard and the start page; its mark
  becomes `DocumentMark`.

## Capabilities

### Modified Capabilities

- `guest-access`: the guest layout's header replaces the floating bar; a guest is offered an account
  where the preview offered the career profile. `guest-access` is introduced by
  `guest-try-before-signup` (#117), which is not archived yet, so its requirement is amended there
  in place (CLAUDE.md: amend the earlier change) and this change carries no delta.

## Impact

- `apps/web`: `guest/GuestLayout.tsx`, `guest/StartPage.tsx`, `routes/SavedResume.tsx`
  (`routes/headerLead.ts` removed), `components/SidePanel.tsx`, `components/FloatingBack.tsx`,
  `components/DocumentMark.tsx`, `features/tailor-wizard/Scene.tsx`, `ResumeStep.tsx`,
  `TailorWizard.tsx`, `messages/{en,es}.json`, `guest/guest.spec.tsx`.
- **No API, data, model or PII change.**
