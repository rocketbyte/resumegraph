# Design — marketing-also-included

## Placement

Problem → how → proof → templates → **included** → pricing → FAQ. After the templates because it
is for a reader already sold on matching; before the pricing because it is what the price buys.
`render.spec.ts` asserts the order.

## The cards

One grid of three cards, collapsing to one column on a phone. Each card is a light panel mock,
then an `h3` and a sentence. The mocks are `aria-hidden`: each card's sentence carries its full
meaning, so hiding the picture loses nothing.

- **Letter**: a greeting, one highlighted line from the hero's candidate, two placeholder bars.
- **Translation**: the page's own language → the other, then four more language names and
  "+N". Names are the Latin-script entries of the catalog, because the site ships Latin font
  subsets only; the count is the catalog's length.
- **Export**: a file name and a Download button.

## Rejected

- **More hero scenes** — see the proposal.
- **Screenshots of the app** — the site ships no images, and a screenshot goes stale in silence.
