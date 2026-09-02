## ADDED Requirements

### Requirement: The document carries a bounded spacing and accent of its own

The document style SHALL carry, in addition to its typeface, ink and size scale, a **density** and
an **accent colour**, both drawn from curated sets defined in the framework-free domain layer.

Density SHALL be a **multiplier on the template's own vertical rhythm**, not a set of measurements,
so that the relationships a template defines between its parts are preserved at every setting.

The accent SHALL be drawn from the **same palette as the document ink**, so the product maintains one
vetted set of document colours rather than two.

Both SHALL be optional. A document that sets neither SHALL render exactly as the template defines it.

A template SHALL decide what each token means: the same token MAY resolve to different measurements
in different templates. No stored value SHALL carry a measurement, a colour literal, a class name, or
a style object.

#### Scenario: Density changes the document's rhythm

- **WHEN** a candidate sets a more open density
- **THEN** the space between the document's parts increases and their relative proportions are
  preserved

#### Scenario: An unstyled document is unchanged

- **WHEN** a document with no density and no accent is rendered
- **THEN** it renders exactly as the template defines it

#### Scenario: Tokens carry no measurements

- **WHEN** a stored document style is inspected
- **THEN** it names tokens, and contains no measurement, colour literal, class name, or style object

#### Scenario: A template decides what a token means

- **WHEN** the same density is applied in two templates
- **THEN** each resolves it through its own stylesheet

### Requirement: A section can be given space above it

A document SHALL be able to record **extra space above a named section**, from a curated set of named
values, so that a crowded section can be opened up without changing the document's text size.

The curated set SHALL be a **scale of whole steps** in the template's own spacing unit, wide enough
that opening a gap feels like adjusting it rather than choosing between a few presets, and finite so
that every reachable value remains enumerable — which is what the ATS guarantee below is checked
against. A step SHALL remain a token: the number counts the template's own unit, and no measurement
leaves the domain layer.

Section spacing SHALL be keyed by the section it applies to, SHALL name at most one value per section,
and SHALL be stored as a list so that clearing a value removes it rather than merging it back.

Section spacing SHALL be optional and additive. A document that sets none SHALL render as the
template defines it.

Setting section spacing SHALL NOT change the document's text, its order, or any other stored value.

#### Scenario: A section can be opened up

- **WHEN** a candidate adds space above a section
- **THEN** the gap above that section increases and the rest of the document is unchanged

#### Scenario: The scale is steps of the template's own unit

- **WHEN** the same step is applied in two templates
- **THEN** each resolves it through its own spacing unit, so the same token is a different measurement
  in each

#### Scenario: The scale is finite

- **WHEN** the spacing catalog is enumerated
- **THEN** it yields a bounded list of steps, and no value outside it can be stored

#### Scenario: Clearing spacing leaves no trace

- **WHEN** a candidate sets spacing on a section and then clears it
- **THEN** the stored document holds no spacing for that section

#### Scenario: One value per section

- **WHEN** a stored document names the same section twice
- **THEN** it is rejected

### Requirement: Space above an entry is recorded on the entry, not on its section

A document SHALL be able to record extra space above an **individual entry** — one role, one
qualification, one skills group — from the same scale the sections use, so that a candidate can
separate two jobs without opening up every job.

Entry spacing SHALL be addressed by the entry's own path in the résumé, through the per-field
formatting record that already travels the save path, so that the space follows the entry when the
document is reordered rather than staying at the position it was set in.

Entry spacing SHALL be optional and additive, and SHALL be dropped when returned to nothing.

#### Scenario: One entry is separated from the one above it

- **WHEN** a candidate adds space above a single role
- **THEN** the gap above that role increases and every other role in the section is unchanged

#### Scenario: Space follows the entry through a reorder

- **WHEN** a candidate spaces an entry and then moves it
- **THEN** the space is above the entry in its new position

### Requirement: Every reachable styling combination satisfies the template's ATS guarantees

The set of styling values SHALL be **bounded and enumerable**, so that the guarantees a template
advertises can be verified against every combination a candidate can reach.

For each template, every combination of typeface, size scale, ink, accent, density and section
spacing SHALL satisfy that template's stated ATS guarantees — including that its text remains real
and extractable, that its column structure is unchanged, and that it remains legible when printed in
greyscale.

A styling value that cannot satisfy those guarantees in a template SHALL NOT be offered for that
template.

#### Scenario: The full combination space is checked

- **WHEN** every reachable combination of styling values is rendered in a template
- **THEN** each one satisfies that template's stated ATS guarantees

#### Scenario: Styling cannot change the column structure

- **WHEN** any styling combination is applied
- **THEN** the template's column structure is what its guarantees claim

#### Scenario: Styling cannot make the document illegible in greyscale

- **WHEN** any accent and ink combination is rendered in greyscale
- **THEN** the document's text remains legible
