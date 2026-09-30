# marketing-hero-demo

## Why

The hero pairs the promise with a still image of a finished resume. A visitor sees the output
but not the thing that produces it: the posting read the way a hiring team reads it, the gaps
found, one plain question, and a resume that now matches. That sequence is the product, and
it currently sits two bands below the fold, where many visitors never scroll.

The H1 also never says "resume", which is the word the page ranks on and the word a visitor
scans for to confirm they are in the right place.

## What Changes

- The hero becomes a light split band: an eyebrow pill, the headline with a short brand rule
  under it, the paragraph, one primary button with a quiet "See how it works →" link, and three
  checked facts. On the right, the demo sits across a slanted light-blue panel with a faint grid
  that runs off the edge of the screen. The split and the slanted panel come from the 21st.dev
  "Hero Section 2" reference; its dark ground was tried and rejected as not friendly enough.
- The still document is replaced by a **looping product demo** in five labelled scenes: the
  posting read and its screening terms marked; its requirements tagged Strong / Partial / Gap
  with a 58% match; one question answered; two vague bullets rewritten, before and after, in
  the posting's terms; and the finished resume **rendered in the Executive template**, the
  rewritten bullets highlighted, the match rising to 89%, with its receipt.
- The loop **opens on the finished resume** (the last scene) so the payoff is seen first, and
  that scene shows the window's next actions — PDF, cover letter, translate — as a glance at
  what comes after, without adding a scene.
- The demo follows one **accounting** candidate (a senior accountant applying to a month-end
  close role). The career is common, and its wins (days off the close, accounts reconciled)
  are concrete. The candidate and the company are invented; each locale has its own person.
- The demo is **markup and CSS only**: no video, no image, no library, no second script. The first frame is readable without motion.
  With `prefers-reduced-motion` it shows the finished resume, and it pauses on hover.
- The hero **fills the screen** under the masthead (spacing and type tighten on short laptop
  screens so it still fits), and the first scroll down from the top **lands on the next section**;
  after that, scrolling is normal. This takes a few lines in the page's one script: CSS scroll
  snapping was measured and failed (Chromium snapped the wheel back to the hero; WebKit snapped
  upward scrolls back to the top). The script stays byte-identical on every page, its CSP hash in
  `firebase.json` is updated, and it does nothing on touch or where the hero is taller than the
  screen. With reduced motion the jump is instant.
- The H1 gains the primary keyword: "A resume matched to every job." / "Un currículum adaptado
  a cada oferta." The paragraph states what the reader gets (what they really did, in the words
  the role screens for), the secondary link names its destination ("See the 3 steps"), and the
  facts row drops "Start free" (the button says it) for the privacy promise the FAQ already
  makes: "Your data never trains a model".

## Capabilities

### Modified Capabilities

- `marketing-site`: the hero demonstrates the product instead of showing a still result.

## Impact

- `apps/marketing`: `content.ts`, `content.es.ts`, `locale.ts` (`SiteCopy.heroDemo` replaces
  `documentMock`), `render.ts` (`renderHeroDemo` replaces `renderDocumentMock`),
  `vite.config.mts`, every page's HTML (the shared script), `firebase.json` (its CSP hash),
  `site.css`, `render.spec.ts`. The last scene reuses the
  gallery's `renderTemplatePaper`, so the hero and the gallery draw Executive one way.
- No adapter, no port, no endpoint. **Zero LLM spend. No PII**: every line of the demo is
  invented, with no session and no field behind it.
