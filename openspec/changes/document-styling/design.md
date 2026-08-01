## Context

The formatting model from #30 is sound and half-built. It established that a
node may accept **bounded formatting values drawn from the catalog** — a boolean
emphasis, a named alignment, a named ink — and that the template's stylesheet
decides what they mean. Fonts, inks and the size scale were built on that
footing. Spacing and colour were not.

The gap shows up as controls used for the wrong job: the only way to close a gap
above a section is to shrink the whole document's text.

The constraint is the ATS claim on every template card. A bounded set is
enumerable, so "no reachable combination contradicts the guarantees" is a test. A
free set is not, so the same sentence becomes a hope.

## Goals / Non-Goals

**Goals:**

- Section spacing, document density, accent colour and themes, all bounded.
- Every reachable combination testable against the template's ATS guarantees.
- Additive and optional storage — nothing migrates, nothing looks different until
  someone changes something.
- The template keeps deciding what every token means.

**Non-Goals:**

- Free values, layout control, per-word styling, or a non-ATS template category.

## Decisions

### 1. Tokens name intentions; stylesheets assign measurements

Every new value is a name — `roomy`, `md`, `navy` — resolved to a measurement by
the template's own CSS through a custom property, exactly as `--h-font`,
`--h-ink` and `--h-scale` already work in `harvard.css`.

So `roomy` may be a different number of millimetres in Executive than in Harvard,
which is correct: the templates have different rhythms, and a token that carried
its own measurement would flatten them.

_Alternative — store measurements._ Simpler to render and wrong in every other
way: it moves typographic decisions from the stylesheet to the stored document,
makes each template's rhythm unexpressible, and turns a bounded set into an
unbounded one the moment anybody wants a value between two of them.

### 2. Accent reuses the ink palette rather than adding a second one

An accent is a document colour, and the product already has a vetted document
colour palette whose comment explains precisely why it is what it is —
low-chroma, dark, legible in greyscale print. A second palette would be a second
answer to the same question and a second thing to keep honest.

So `accent` is an `InkId`. The catalog does not grow; a field is added that
points into it.

### 3. Section spacing is keyed by section, not by field path

"Space above Experience" is not a property of any field, so it cannot ride in
`ResumeFormats`, which is keyed by `ResumeFieldPathSchema` and validates against
the résumé's shape.

It becomes its own small list on the presentation, keyed by a **section id** from
a fixed enum — the sections the résumé already has. That needs no composition
model and no new identity scheme, so it is independent of #37.

A list rather than a map, for the reason `edits` and `formats` are both lists:
`RunStore.update` writes through Firestore's `set(…, { merge: true })`, which
deep-merges maps, so a spacing the candidate cleared would survive its own
clearing.

### 4. Density is a multiplier, exactly as scale is

Density multiplies the template's own vertical rhythm the way `scale` multiplies
its type scale, and for the same reason: the template's spacing is a set of
relationships, and a multiplier preserves them where a set of measurements would
let a candidate put more air between a heading and its own body than between two
sections.

Bounded to a small named set rather than a continuous range, because the useful
positions are "tighter", "as designed" and "more open", and because three named
values are three test cases.

### 5. A theme writes values and is not stored

A theme is a **preset**: choosing it writes a concrete font, ink, accent and
density into the document style, and nothing records that a theme was used.

Storing the theme id instead would make a document's appearance depend on a
definition that can change after it was saved — the same class of problem as the
render-version gap in #37, reintroduced for no benefit. Writing values keeps
rendering a pure function of concrete stored data, which is what `pdf-export`
requires.

The cost is that the editor cannot say "you are on the Slate theme" after the
fact. That is a label, and it is not worth a second source of truth.

### 6. Defaults are the templates' current appearance

Every new field is optional, and absent means what the template does today.
`DEFAULT_DOCUMENT_STYLE` gains `accent` and `density` at the values that render
identically to now. So no stored document changes, nothing migrates, and the
diff to every existing résumé is zero pixels until somebody moves a control.

### 7. The guarantees are tested, not asserted

A test enumerates the full product of tokens — every density, every accent, every
section spacing — and checks each against the selected template's stated ATS
list: still single-column where claimed, still real text, still legible when
printed in greyscale. This is only possible because the set is bounded, and it is
the reason it is bounded.

## Risks / Trade-offs

- **More controls make the toolbar busier** → Section spacing belongs on the
  section, not in the global bar; themes collapse four decisions into one; the
  bar's existing two-group structure (document / selected line) still holds.
- **A candidate can make a worse-looking résumé** → True of the existing font and
  ink controls too. Bounding limits the damage to "not the prettiest arrangement"
  rather than "unreadable when printed".
- **Density plus scale can interact to overflow a page** → Both are bounded, both
  repaginate live, and the page count is visible on the canvas as it changes.
- **Accent could be applied where a template needs contrast** — white-on-navy in
  Executive's header band → The template decides where the accent lands, and its
  stylesheet keeps the paired foreground; the token names the colour, not the
  rule that uses it.

## Migration Plan

None. Every field is optional and additive; absent means the current appearance.
Rollback is the previous bundle, and documents saved with the new fields stay
valid because the fields are optional on read.

## Open Questions

- Whether density should also affect the page margin. It is the template's, and
  changing it changes where the printed page ends — so it stays out until the
  export path in #38 is real and the effect can be seen on paper.
