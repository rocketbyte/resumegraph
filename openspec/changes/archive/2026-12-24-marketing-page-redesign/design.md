# Design — marketing-page-redesign

## The reference, and what is actually being taken from it

[menudoapp.com](https://menudoapp.com) is a consumer finance landing page. What is
borrowed is its **grammar**, not its content or its colour story.

Read off its served CSS:

| Thing        | Reference value                                                               |
| ------------ | ----------------------------------------------------------------------------- |
| Typeface     | Poppins, weights 400 / 500 / 600 / 700, `font-display: swap`                  |
| Ground       | `#fff`; secondary surface `#f1f1f8`, muted `#f3f3f7`, tinted accent `#eeecff` |
| Ink          | `#1a1a1f`; muted `#70707d`; hairline `#e4e4eb`                                |
| Primary CTA  | near-black `#15151a` on `#fafafa` — not the brand hue                         |
| Brand signal | green `#4a9c42`, with a `#e3f9e0` tint behind it                              |
| Radius       | base `1rem`, scaled to `1.4×`, `1.8×`, `2.2×` — cards reach `2.5rem`–`2.8rem` |

Its structure: header → hero (two-line headline whose second line is the payoff,
sub-line, actions, product mocks) → capability grid → **three demonstrated
features**, each a mock beside a caption → a band → FAQ → three-column footer.

What is **not** borrowed: green as the primary brand hue (Resume Graph is violet
and stays violet — the reference's own accent tint `#eeecff` is a violet, so the
pairing is native to this system), the emoji-heavy chrome, and the app-store
furniture, which this product has no equivalent for.

## D1 — Poppins is set in the marketing stylesheet, not in the token library

`libs/ui-tokens` is imported by `apps/web` **and** `apps/marketing`, and its own
comment states the point of `--font-sans` / `--font-display`: that "both apps read
these so the two properties cannot drift into two typefaces". Changing Poppins in
there would reskin the entire application as a side effect of a landing-page
change, which is exactly the kind of blast radius the `no-overlapped-features`
rule exists to prevent — `design-system` is owned by `web-design-system` (#14)
and retuned by `web-stitch-redesign` (#19) and `dark-mode-tokens` (#55).

So the override lives in `apps/marketing/src/site.css`, after the token import:

```css
@import '@cvgs/ui-tokens/tokens.css';

:root {
  --font-sans: 'Poppins', …;
  --font-display: 'Poppins', …;
}
```

The comment in `libs/ui-tokens` is about the two **product** surfaces not drifting.
A commercial page is a different room from the application it sells, and the
reference makes the same choice. The spec delta records this as a deliberate,
scoped divergence rather than leaving it as an accident someone later "fixes".

`Source Serif 4` is removed from the `<link>` entirely: `site.css` sets
`--font-serif` nowhere, so it has always been four optical-size axes downloaded
to render nothing.

## D2 — Marketing-local tokens, prefixed `--m-`

The page needs values `libs/ui-tokens` does not have: a brand ramp, a cool
neutral set, and radii far larger than `--radius-2xl` (10px). They live in
`site.css` under an `--m-` prefix so a reader can tell which values belong to the
shared system and which belong to this page, and so a later token-library change
cannot silently collide with one.

```css
--m-ink: #101418; /* cool near-black */
--m-panel: #f5f7fa;
--m-line: #e6eaf0;
--m-muted: #5f6b7a; /* 5.42:1 on white, 5.05:1 on --m-panel */

--m-brand: #0071e3; /* fills AND text — 4.70:1 both ways */
--m-brand-hover: #0062c8;
--m-brand-ink: #0a5bb5; /* small text on the tint — 5.80:1 there */
--m-brand-tint: #e8f1fd;
```

**A cool azure at hue 210°, well clear of indigo.** One value carries nearly the
whole page, because it is legible in both directions: `#0071e3` measures 4.70:1
under white _and_ 4.70:1 as text on white. The same blue can fill a button and
set a sentence, so the ramp needs only one exception — `--m-brand-ink`, for small
text on the tint, where the base value is 4.12:1.

That is a real difference from the green this replaced, not a tidying-up. The
green needed a separate fill value and a separate text value because its true
value cleared neither floor cleanly; two tokens disappeared with the hue change.

Every neutral is cooled to sit with it. A palette whose accent is cool and whose
greys are warm reads as assembled rather than designed, and that mismatch is
visible long before anyone can name it.

The match report's verdicts are **aliases onto the ramp**, not a third hue:
`--m-match` is `--m-brand`, `--m-match-soft` is `--m-brand-tint`. A match is the
good outcome the product exists to produce, so the colour meaning "we did this"
and the colour meaning "this is us" are correctly the same one — and on a page
built to look quiet, a success green beside a brand blue beside a warning amber
is one hue too many. The gap keeps amber and is the page's only warm colour,
which is exactly why it still reads as the thing wanting attention.

## D3 — Nothing on this page announces itself

Three devices were removed because together they made the page look generated
rather than designed.

**The pill eyebrow.** A filled, rounded chip with a leading dot and letterspaced
uppercase, stamped above every section heading. It is the house style of every
generated landing page; it turned six different sections into six identical
chips; and it added a coloured object to a layout whose job is to stay quiet.
Sequence is carried by the step numbers in the spine instead — `01`, `02`, `03`
as tabular figures beside the step, which says the same thing as type.

**Centred everything.** Centred heading over centred lede over a symmetric card
row, repeated down the page. Type set to a left margin gives the page an axis and
the eye picks up each next line without hunting for where it starts. Only the
closing band stays centred, because it is one line and one button.

**Chrome around every sentence.** The problem beats were three bordered, filled,
shadowed boxes carrying one sentence each — a lot of container for very little
content, and it made three observations read as a feature comparison. They are a
hairline and type now. Cards keep a hairline and their ground; the single soft
shadow is spent only where something must read as lifted _off_ a panel, which is
the illustrations.

The recommended plan changed with them. It was a near-black slab — the heaviest
object on a page built to stay light — and it dragged a whole family of overrides
behind it to make its own text legible again. A brand-coloured edge says "this
one" in one declaration and leaves the three cards comparable, which is the only
thing a pricing row has to do.

## D4 — One spine, not three bands saying the same thing

The page carried a four-card capability grid, a three-card "how it works" rail,
and three demonstrated features. Between them they said the same thing three
times in ten cards. A reader does not experience that as thoroughness — they
experience it as a page that will not get to the point, and they leave in the
middle of it.

They are one band now. The three demonstrated moments **are** the three steps:

| Band        | Job                                                            |
| ----------- | -------------------------------------------------------------- |
| Hero        | The promise, the two actions, and the finished document        |
| The problem | Three one-sentence beats, then the before/after as their proof |
| The spine   | 01 paste · 02 answer · 03 receive — each beside its own mock   |
| Pricing     | Unchanged, restyled                                            |
| FAQ         | The objections                                                 |
| Close       | One action                                                     |

Each step carries the time it costs — "A few seconds", "Five minutes", "Under two
minutes". That is the only part of the deleted rail worth keeping, and it belongs
beside the step it describes rather than in a section of its own.

## D4a — The before/after comparison is gone, and so is the last script

A drag-to-reveal slider over two lists of prose cannot be made to look finished.
The reveal clips at a vertical seam, so every visible line is cut mid-word — and
the failure is in the _concept_, not in the implementation: the figure was
re-tuned three times (direction of the clip, width of the panes) and each fix
produced a differently broken frame. Held narrow, the sentences crossed the seam
and were chopped in half. Held wide, they ended before the seam and the revealed
pane was an empty rectangle.

It also carried the only `<script>` on the page. With it removed, the page renders
completely in its first response with no JavaScript at all — a property now
asserted by a test rather than left as a habit.

What went with it is real: `TRANSFORM` was the page's one piece of before/after
evidence. If that argument is wanted back, it belongs as a **static two-column
figure** — before muted, after emphasised, both fully legible, no clipping and no
interaction — which shows the same thing and has none of the failure modes above.

## D5 — The mocks are markup, and they are illustrations

Each demonstrated feature is a `<figure>` of ordinary elements — rows, pills,
a tick, an alert glyph — styled by the same tokens as the rest of the page. Not
screenshots, which go stale silently and cannot be read by a screen reader; not
canvas or SVG scenes, which cannot reflow.

Each is `role="img"` with an `aria-label` describing what it shows, matching how
the existing `.audit` block already handles this, so assistive technology gets
the illustration's meaning rather than a stream of decorative fragments.

Their content is invented for the page. This is stated in the spec delta rather
than left to good behaviour: the page's whole promise is that the product does
not fabricate a candidate's experience, and a landing page illustrating that
promise with a real candidate's resume would be the most complete failure of it
available.

## D6 — Risks

- **Poppins is a wide face.** At the same rem sizes it sets longer than Plus
  Jakarta Sans, and the hero headline is `clamp()`ed against a two-column grid.
  The display sizes are retuned rather than inherited, and `--measure` is left
  alone so no paragraph outgrows its column.

- **A near-black button next to a violet one** could read as two primaries. The
  secondary action is therefore ghosted — transparent with a hairline — as in the
  reference, so the page has exactly one filled action per band.

- **The term tabs are load-bearing.** `render.spec.ts` asserts on
  `.plan__term-input {`, `[value='<term>']:checked` and `[data-panel='<term>']`.
  The plan card is restyled around those selectors, never through them.
