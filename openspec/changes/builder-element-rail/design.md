# builder-element-rail — Design

## Decisions

### 1. A store, not a component per gap

`RailProvider` installs one `pointerover` listener and `focusin`/`focusout` listeners on the document.
From each event it resolves the innermost `[data-rail-key]` host, and holds three keys: hovered,
focused and pinned. Pinned is set during a drag, so that a drag which leaves the container keeps its
rail.

Each host subscribes with `useSyncExternalStore` to a boolean for its own key. A hover change
therefore re-renders exactly two hosts: the one losing it and the one gaining it.

### 2. Inside the host, outside the page

The rail is chrome (`data-chrome`, not printed) rendered inside the host element. Because it is
absolutely positioned, it adds no layout, and it can use the host's own reorder handle. It sits
beside the page in the same gutter the knobs used (`--tpl-space-margin` plus the bleed), and is
centred on the host with `top: 50%; translate: 0 -50%`.

### 3. Faint on hover, solid when it matters

The rail is at 0.55 opacity while only hovered. It is at 1 when:

- its entry is selected,
- focus is inside the host,
- a drag is under way, or
- the pointer is on the rail itself.

It fades in over 140 ms, and reduced motion removes the fade.

### 4. The space control keeps its contract

The drag arithmetic, the quantisation, the keyboard slider (arrows and Page keys, Home and End)
and the accessible name `Space above <label>` are unchanged. While the control is hovered or
dragged, the gap above the host is tinted and shows its value, so the candidate sees what the
icon acts on.

### 5. What does not get a rail

Bullets, inline items and fields keep the existing compact toolbar when selected. The rail is for
containers only.
