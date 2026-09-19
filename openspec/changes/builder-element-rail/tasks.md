# builder-element-rail — Tasks

- [x] 1.1 `rail/rail-store.tsx`: provider, delegated hover and focus, pin, and per-key subscription.
- [x] 1.2 `rail/ElementRail.tsx`, `rail/SpaceControl.tsx`, `rail/rail.css`. The space drag moves out
      of `SpaceHandle`.
- [x] 1.3 Sections: `useSpaceSlot` renders the section's rail. Entries: `AuthoredItems` renders the
      entry's rail for entry and section shapes, and the compact toolbar otherwise.
- [x] 1.4 Remove the knob column and its styles.
- [x] 1.5 Tests: the store's hover and pin behaviour, the rail's states, and the updated space and
      toolbar tests.
- [x] 2.1 `nx run-many -t test typecheck lint` and `openspec validate builder-element-rail --strict`.
