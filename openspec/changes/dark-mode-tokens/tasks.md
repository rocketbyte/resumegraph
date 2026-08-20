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
- [x] 2.4 **Leave what is legitimately literal.** The résumé's paper (D3), `var(--token, #fff)`
      fallbacks, shadow alphas, and the two saturated accent gradients that read correctly on either
      ground. A sweep that also changed those would be a sweep nobody could review.
- [x] 2.5 Update the comments that named the old literals. A comment quoting a value that is no
      longer in the file is worse than no comment.

## 3. The guard

- [x] 3.1 `apps/web/src/theme-tokens.spec.ts` — a pale token with no dark answer fails the build
      (`design.md` D4).
- [x] 3.2 A dark override whose name matches no light token fails too. That typo is silent today:
      the token simply never applies and the light value is what a dark screen keeps showing.
- [x] 3.3 **Verify the guard actually fails.** Removed one dark override, watched the test report
      that exact token, restored it. A guard nobody has seen fail is a guard nobody knows works.

## 4. Close-out

- [x] 4.1 `openspec validate dark-mode-tokens --strict` passes.
- [x] 4.2 `pnpm nx run-many -t lint test typecheck -p web core` passes with `--skip-nx-cache`.
- [x] 4.3 No new dependency, no contract change, no PII: this change touches colour only.
- [ ] 4.4 **Needs a person.** Open the app in dark mode — the résumé preview, the editor, the career
      record, the plan card. The measured figures say the text is legible; they do not say the
      screen looks like one product. And the open question in `design.md` (dark's accent is still
      the pre-reskin indigo) is a judgement someone has to make by looking.

## Notes

- **Why this is its own change.** It is not part of `resume-preview-redesign` (#53): the same defect
  runs through the shell, the editor and the career record, and the fix is in the token library that
  both apps consume.
- **Verification.** 450 web / 323 core tests, lint and typecheck, all with `--skip-nx-cache`.
  `api:typecheck` fails on `payments/apply.spec.ts` — pre-existing, from in-flight billing work,
  untouched here and provably failing on a clean checkout of that file.
