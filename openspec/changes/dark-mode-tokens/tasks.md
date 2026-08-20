## 1. Tokens

- [x] 1.1 Add the themed-surface tokens to `libs/ui-tokens/src/tokens.css`, in **both** the
      `:root` and `[data-theme='dark']` blocks (`design.md` D1). Named for the job each does — a
      name that describes a colour cannot tell the next person what its dark value should be.
- [x] 1.2 Dark values are chosen for the relationship, not dimmed from light: a tinted panel steps
      off the ground it rests on in both themes (D2).
- [x] 1.3 `--ring-inset` gains a dark value. Its whole job is keeping a card's edge legible where a
      shadow on a dark ground has nothing to fall on, and it was the light hairline — invisible.
- [x] 1.4 Merge the near-identical literals rather than porting each one: three greens and two green
      backgrounds were one job at lightnesses nobody chose.

## 2. Stylesheets read tokens

- [x] 2.1 `shell/shell.css` — the current nav row, the plan card and its meter, the identity row at
      the foot of the rail, the brand ink, the content card's ground.
- [x] 2.2 `routes/saved-resume.css` — the score panel's gradient, its tiles, the improvements rows,
      the finished pill, the tick, the stage.
- [x] 2.3 `features/template/designer.css`, `features/tailor/tailor.css`,
      `features/profile/profile.css`, `styles.css` — the remaining inks, the danger ink, the
      scrollbar.
- [x] 2.4 **Leave what is legitimately literal.** The résumé's paper (D4), `var(--token, #fff)`
      fallbacks, shadow alphas, and the two saturated accent gradients that read correctly on either
      ground. A sweep that also changed those would be a sweep nobody could review.
- [x] 2.5 Update the comments that named the old literals. A comment quoting a value that is no
      longer in the file is worse than no comment.

## 3. One token, one job

- [x] 3.1 **Split danger into ink and fill.** `--color-danger` is error TEXT, a field's border, a
      badge's label — so on a dark screen it has to be light. The destructive BUTTON needs the
      opposite: dark enough for white to sit on it. One token doing both drew Delete account as a
      pale salmon block, the loudest thing on a dark page. `--color-danger-fill` /
      `--color-on-danger`, used by `.ui-btn--danger` and the editor's error action. White on the
      dark fill measures 6.55:1 against light's 6.46:1, so the control carries the same weight in
      both themes.
- [x] 3.2 The page's ground moves into the token library. It was set in a component `:root`, which
      applies to BOTH themes — see 4.2.

## 4. The guard

- [x] 4.1 `apps/web/src/theme-tokens.spec.ts` — a pale token with no dark answer fails the build
      (`design.md` D5).
- [x] 4.3 A dark override whose name matches no light token fails too. That typo is silent today:
      the token simply never applies and the light value is what a dark screen keeps showing.
- [x] 4.2 **No stylesheet outside the token library sets a colour token.** The leak this catches
      shipped while this change was being written: `--color-bg: #f5f5f5` in `side-panel.css`'s
      `:root` gave the light app a softer ground and set the DARK app's ground to light grey too — a
      plain `:root` in a component sheet has the same specificity as `[data-theme='dark']` in the
      token library and loads after it. A component `:root` stays the right home for layout customs
      (`--side-panel-w`); it is never the right home for a colour.
- [x] 4.4 **Verify each guard actually fails.** Removed one dark override, and separately re-added
      the leaked `--color-bg`; each time the test named that exact token and file, and each was
      restored. A guard nobody has seen fail is a guard nobody knows works.

## 5. Close-out

- [x] 5.1 `openspec validate dark-mode-tokens --strict` passes.
- [x] 5.2 `pnpm nx run-many -t lint test typecheck -p web core` passes with `--skip-nx-cache`.
- [x] 5.3 No new dependency, no contract change, no PII: this change touches colour only.
- [ ] 5.4 **Needs a person.** Open the app in dark mode — the résumé preview, the editor, the career
      record, the plan card. The measured figures say the text is legible; they do not say the
      screen looks like one product. And the open question in `design.md` (dark's accent is still
      the pre-reskin indigo) is a judgement someone has to make by looking.

## Notes

- **Why this is its own change.** It is not part of `resume-preview-redesign` (#53): the same defect
  runs through the shell, the editor and the career record, and the fix is in the token library that
  both apps consume.
- **The ground is now #f8f9fb in light**, moved out of a component `:root` rather than reverted —
  the intent was right and the location was not. It is a TOKEN, so `apps/marketing` inherits it: the
  marketing site's page ground goes from near-white to the same soft, faintly cool grey. That is
  consistent with "one brand from one source", but it is a visible change to a surface this change
  did not set out to touch, and it should be looked at. The two contrast floors measured against the
  ground still hold: `--neutral-500` as text is 4.79:1 (AA), `--neutral-450` as a control edge is
  3.25:1 (WCAG 1.4.11 wants 3:1).
- **Verification.** 451 web / 323 core tests, lint and typecheck, all with `--skip-nx-cache`.
  `api:typecheck` fails on `payments/apply.spec.ts` — pre-existing, from in-flight billing work,
  untouched here and provably failing on a clean checkout of that file.
