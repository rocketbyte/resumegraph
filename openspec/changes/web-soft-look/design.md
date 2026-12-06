# web-soft-look — Design

## Context

The look lives in `libs/ui-tokens/src/tokens.css` and `apps/web/src/theme.css`. Components
reference semantic tokens only, so most of this change is token values. One earlier pass tinted
the neutral ramp toward the brand hue. The owner rejected it ("the problem is not the gray"), so
the ramp keeps #138's values and the change works on style instead.

## Decisions

### Grey stays grey; colour gets a job

The greys keep every contrast ratio #138 measured. Colour appears only where it means something:
blue is "act", violet is "the model does this", green is "included". White on `--gradient-ai`
is 4.99:1 on the lighter stop and 5.30:1 on the darker, so the Tailor label clears AA. In the dark
theme the spark is lifted to L ≈ 0.75 (7:1+ on the surface).

### Soft, not bubbly

Radii move up one step (10 / 14 / 16px), short of the pill shapes that read as a consumer toy.
Only the decorative hairline gets lighter. `border-strong`, which has a 3:1 floor because it
bounds controls, is unchanged.

### Motion

`cubic-bezier(0.22, 1, 0.36, 1)` settles longer than the old curve without overshooting.
Durations rise 40ms each and stay under 400ms. Reduced motion still turns the page arrival into
a fade.

### Centred column

`PAGE` caps at `--container-wide` and centres itself, so every screen shares Applications'
edges. A 1200px column for "reading" pages was tried and rejected: moving between pages, the
title and the tools jumped sideways. No screen chooses its own width.

### Nunito

The product's promise is a resume without stress or effort, so the type should feel warm rather
than technical. Nunito's rounded terminals are the softest of the faces that stay legible at
14px. Quicksand is rounder, but too thin for body text, and Inter read as "robotic". It is
loaded as a variable font (`wght 400–800`) from the same origin as before, so the CSP does not
change.

## Risks

- More colour can slide back into the accretion `web-clean-calm` fixed. Mitigation: each hue is
  a token with a stated role, and a screen does not pick its own.
