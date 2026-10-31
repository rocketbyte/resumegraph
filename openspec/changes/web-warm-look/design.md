# Design: web-warm-look

## Context

The sources consulted were mostly practitioner blogs, so they set a direction rather than prove
one. Recurring points: warmth has to extend to interactive elements; warm palettes cost contrast;
hover feedback belongs under about
200ms with press feedback near 100ms; a sidebar should use one organising scheme.

## Decisions

### A separate warm layer, not an edit to `tokens.css`

`apps/marketing` and `apps/extension` import `tokens.css` and marketing reads its text and colour
variables. Editing it would restyle the public site as a side effect. `warm.css` redeclares only the
tokens that change, in the same cascade layer, after `tokens.css`.

_Alternative:_ retune `tokens.css` and pin marketing's values locally. Larger, and it risks the
marketing page's baselines for no gain.

### Blue stays the primary

Terracotta was built and shown first. The owner preferred the previous primary, so the accent family,
the spark, the AI gradient and danger all keep their `tokens.css` values, and the app and marketing
stay on one primary. Only neutrals and scales change.

The blue was measured on grey surfaces, so it was measured again on cream. Two pairs fell under
4.5:1 on the first warm values (light surface-3, dark surface-2), and those steps were moved.
Surface-3, a hover fill, stays at 4.48 and 4.09, each still above the old grey's value:

| Pair                        | Light | Dark |
| --------------------------- | ----- | ---- |
| label on primary            | 5.09  | 5.43 |
| primary as text on surface  | 5.02  | 4.98 |
| primary as text on step 2   | 4.64  | 4.58 |
| primary as text on the tint | 4.61  | 4.91 |

### Tiles carry a hue chosen by the slug

Five pastel pairs (7:1 or better in both themes). A hash of the slug picks one, so a skill keeps its
colour between visits and the list stops being forty copies of one icon.

### Milestones are derived, never stored

1, 5 and 10 tests, and every skill on the profile, skipping any at or above the total. Deleting a
result can take one away, which is honest: they describe the list as it stands.

## Risks

- **A warm ground under a cool accent** is a known mismatch; the owner chose it knowingly.
- **Forms get smaller on desktop.** Kept at 16px on phones to avoid focus zoom.
