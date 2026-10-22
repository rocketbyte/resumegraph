## 1. Icons and actions (apps/web)

- [x] 1.1 Replace `<Icon name>` with direct Tabler imports; icon-naming data holds components
- [x] 1.2 Add `loading` to the shadcn `Button`; migrate legacy `Button` call sites
- [x] 1.3 Migrate `Alert` (add `success`/`warning`), `Badge`, `Avatar` (`Card`/`GlassPanel` move with their feature CSS in the utilities phase)

## 2. Forms and overlays (apps/web)

- [x] 2.1 Migrate `Field`/`Input`/`Textarea` to the shadcn field components, rebased on Base UI `Field` so label, description and error wire themselves
- [x] 2.2 Migrate `Dialog` to the shadcn composition
- [x] 2.3 Replace `useDismiss` menus with `DropdownMenu`/`Popover`; replace the toast queue with sonner
- [x] 2.4 Replace legacy `Tabs`/`SegmentedControl` with shadcn `Tabs`/`ToggleGroup`; `BackBar`, `Loader`, `LoadingState`, `SidePanel` with library compositions
- [x] 2.5 `Dropzone` on `react-dropzone`

## 3. Removal and checks

- [x] 3.1 Move `BrandMark`, `ScoreRing`, `Stepper`, `EmptyState`, `ThemeToggle`, `Card`, `GlassPanel`, `SidePanel` to `components/` (each with its own CSS in the legacy layer) and the theme controller to `lib/theme.ts`; delete `src/ui` and `primitives.css`; prune feature CSS left behind by the old menus
- [x] 3.2 Run `pnpm nx run-many -t test,typecheck,lint,build -p web`, the spec typecheck and format check
