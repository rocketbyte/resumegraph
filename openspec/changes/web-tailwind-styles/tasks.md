## 1. Components

- [ ] 1.1 Small component stylesheets (card, glass-panel, loading-state, score-ring, dropzone, brand-mark, stepper, match-score, billing)

## 2. Screens

- [ ] 2.1 One feature at a time, each verified by a computed-style comparison

## 3. Removal

- [ ] 3.1 Remove the `legacy` layer and the global rules in `styles.css`

## 4. Checks

- [ ] 4.1 `pnpm nx run-many -t test,typecheck,lint,build -p web`, the spec typecheck, `pnpm nx format:check`
