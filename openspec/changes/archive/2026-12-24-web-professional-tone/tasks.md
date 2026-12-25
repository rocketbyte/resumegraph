## 1. Remove the buddy

- [x] 1.1 Wizard: analysis halo shows an icon; building and coaching question lose the buddy
- [x] 1.2 Interview coach: welcome and question lose the buddy; the writing view shows a spinner
- [x] 1.3 Assessments: the next-up card shows an icon tile; the excellent result loses the buddy
- [x] 1.4 Delete `components/buddy/*` and the `buddy-*` animations in `theme.css`
- [x] 1.5 `tools/marketing-shots/capture.mjs`: drop the rule that hid the buddy

## 2. Voice

- [x] 2.1 Rewrite the cheerful lines in `messages/en.json` and `messages/es.json`

## 3. Docs and checks

- [x] 3.1 `docs/design-system.md`: remove "The buddy", add the voice rule
- [x] 3.2 `pnpm nx run-many -t test,typecheck,lint -p web`, `pnpm nx format:check`
- [ ] 3.3 Look at the wizard, the coach and assessments on the homelab stack
