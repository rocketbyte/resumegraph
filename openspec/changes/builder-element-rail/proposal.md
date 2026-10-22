# builder-element-rail

## Why

The builder shows its controls in two different ways:

- A column of knobs runs down the page margin, one for every gap in the document. Each knob is a
  mounted control with its own state, whether anyone is pointing near it or not.
- A horizontal toolbar appears above whichever entry is selected, and it can cover the line
  above.

The margin reads as clutter, the two pieces look unrelated, and the per-gap knobs cost work on
every render of a long resume.

## What Changes

- **One floating rail per container.** A section, or an entry such as a role, a school, a skills
  group or a custom section, shows a small vertical pill in the margin beside the page, centred on
  the container's vertical middle.
  - It appears faintly when the container is hovered.
  - It is at full strength when the container is selected, focused, or being adjusted.
- The rail holds the container's actions:
  - **Space**: an icon showing up-and-down movement. Dragging it opens or closes the space above
    the container, exactly as the gap handle does today, and the gap is highlighted with its
    value while this happens.
  - For entries, **drag to reorder**, **move up/down**, **add below**, and **remove or hide**.
- **Mounted only when needed.** Hover and focus are tracked by one delegated listener feeding a
  small store. Only the container whose state changed re-renders, and a rail exists only for the
  hovered, focused or selected container.
- The column of knobs is removed. Bullets and inline items (links, single skills) keep their
  compact toolbar, because a margin rail cannot point at something in the middle of a line.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `template-editing`: the gap control moves into the container's rail and is discoverable on
  hover rather than marked at rest. Containers carry one floating rail.

## Impact

- `libs/resume-templates`: new `rail/` (store, rail, space control, styles), `useSpaceSlot` and
  `AuthoredItems` wiring. `SpaceHandle` becomes the rail's space control.
- `apps/web`: the preview/tests that reach the space control hover or focus first.
- No data, API or PII change. **Zero LLM spend.**
