# web-one-component-library

## Why

`apps/web` has two component libraries: the shadcn/Base UI components in `components/ui` and the
older hand-written `src/ui` (25 files, ~1,900 lines, plus `primitives.css`), used by 67 files. Many
`src/ui` pieces are adapters that re-expose shadcn under a second API; others re-implement what a
library already does — tabs with their own keyboard handling, outside-click menus (`useDismiss`), a
toast queue, a file drop zone, a name-to-icon lookup. Two APIs for the same thing means every
screen picks one, reviewers learn both, and fixes land in one and not the other.

## What Changes

- **Icons**: call sites import Tabler icons directly; the `Icon` name lookup is removed. Data that
  names an icon holds the Tabler component.
- **Actions and feedback**: `Button`, `Alert`, `Badge`, `Card`, `Avatar`, `Spinner` and `Empty` are
  the shadcn components. The shadcn `Button` gains `loading`; `Alert` gains `success` and `warning`.
- **Forms**: `Field`, `Input`, `Textarea` are the shadcn field components.
- **Overlays**: dialogs use the shadcn `Dialog` composition; hand-rolled menus that dismiss on
  outside click use `DropdownMenu`/`Popover`; the toast queue is sonner.
- **Navigation and choice**: hand-written `Tabs` and `SegmentedControl` become shadcn `Tabs` /
  `ToggleGroup`.
- **Files**: the drop zone uses `react-dropzone`.
- **Kept as app components** (product art and compositions, no library equivalent) and moved to
  `components/`: `BrandMark`, `ScoreRing`, `Stepper`, `EmptyState` (with Avo). The theme controller
  stays (it has its own requirement).
- `src/ui` and `primitives.css` are deleted.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: one component library — no second API over it and no hand-rolled equivalent of
  something a library provides.

## Non-goals

- Visual redesign: screens keep their look; small differences (Tabler's default stroke) are
  accepted.
- Moving feature CSS to utilities (a later phase).

## Impact

- **Code**: the 67 files importing `src/ui`, `components/ui/{button,alert}.tsx`, new `components/`
  homes for the kept pieces, `src/ui` and `primitives.css` removed.
- **Dependencies**: adds `react-dropzone`.
- **PII / cost / adapters**: none.
- **Order**: 134, after `web-maintainability-foundations` (#133).
