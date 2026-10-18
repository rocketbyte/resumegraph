## 1. Components

- [x] 1.1 Small component stylesheets (card, glass-panel, loading-state, score-ring, dropzone, brand-mark, stepper, match-score, billing)

## 2. Screens

- [x] 2.1 One feature at a time, each verified by a computed-style comparison

## 3. Removal

- [x] 3.1 Remove the global rules in `styles.css`; the layer left holding only the tokens is `tokens`

## 4. Checks

- [x] 4.1 `pnpm nx run-many -t test,typecheck,lint,build -p web`, the spec typecheck, `pnpm nx format:check`
