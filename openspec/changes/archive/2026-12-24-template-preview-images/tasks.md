## 1. Images

- [x] 1.1 `tools/template-previews/render.mts` and `samples.mts`
- [x] 1.2 Generate `preview.webp` for all 27 templates

## 2. Picker

- [x] 2.1 `previews.ts` maps template ids to image URLs
- [x] 2.2 The wizard's template grid shows the pictures, three to a row, lazily; miniature fallback

## 3. Checks

- [x] 3.1 `pnpm nx run-many -t test,typecheck,lint -p web`, `pnpm nx format:check`
- [ ] 3.2 Look at the picker on the homelab stack
