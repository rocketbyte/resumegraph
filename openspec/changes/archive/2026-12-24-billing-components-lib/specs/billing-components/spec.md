## ADDED Requirements

<!--
  `billing-components` and `libs/ui-billing` are INTRODUCED by `checkout-page` (#51), which
  owns the library, `OrderSummary`, the catalog-derivation rule, the dependency bounds, and
  the call-to-action slot. The requirements below are the ones THIS change adds on top: the
  plan card itself, and rendering it without a client runtime so the static commercial page
  can emit it at build time.
-->

### Requirement: One component source renders the catalog on every surface

The product SHALL present a plan catalog entry through **one** set of components,
held in a workspace library, and every surface that shows the catalog SHALL
render those components rather than markup of its own. A surface MUST NOT
declare its own plan markup or its own plan styling.

The library SHALL own the card's structure, its stylesheet, and the presentation
rules that bind every surface: a term's per-month rate stated together with the
amount actually billed, a saving rendered from a computed value, and the
inclusions a catalog entry names.

#### Scenario: Both surfaces render the same component

- **WHEN** the interactive application and the statically rendered commercial
  page each present the same catalog entry
- **THEN** both render the shared components, and neither declares plan markup
  of its own

#### Scenario: A presentation rule is changed in one place

- **WHEN** the way a plan's price or saving is presented changes
- **THEN** the change is made once in the library, and both surfaces reflect it
  with no edit to either surface

#### Scenario: No surface declares plan styling

- **WHEN** a surface's stylesheets are inspected
- **THEN** the shared plan classes are declared only by the library's
  stylesheet, which each surface imports

### Requirement: The library renders without a client runtime

Every component the library exposes for static rendering SHALL be a pure
function of its props. Such a component MUST NOT hold state, MUST NOT run an
effect, and MUST NOT depend on a browser API being present in order to render
its content.

A surface that renders these components at build time SHALL produce complete
markup, and the page it produces SHALL require no client script to display the
catalog.

#### Scenario: Statically rendered output is complete

- **WHEN** the library's components are rendered to markup at build time
- **THEN** the plan names, prices, billed amounts, savings, and inclusions are
  present in that markup

#### Scenario: A page built from the library ships no framework runtime

- **WHEN** a statically rendered page built from the library is inspected
- **THEN** it loads no framework runtime, and the catalog is readable with
  scripting disabled

#### Scenario: State stays with the surface that can run it

- **WHEN** a presentation depends on a selection the visitor changes — which
  billing term is chosen, or what quantity is set
- **THEN** that state is held by the interactive application, and the library
  receives the current value as a prop

### Requirement: The library asserts the presentation rules it owns

The rules the library owns SHALL be asserted by the library's own tests, and a
rule MUST NOT be asserted in zero places at any point. Where a surface
previously asserted a rule the library has taken over, the library's assertion
SHALL exist before the surface's is removed.

#### Scenario: A shared rule is covered by the library

- **WHEN** the library renders a term
- **THEN** its tests assert that the per-month rate and the billed amount are
  both present, and that the saving equals the computed value rather than an
  authored one

#### Scenario: A surface keeps only what is its own

- **WHEN** a surface's tests are inspected
- **THEN** they assert that surface's own behavior — interaction and checkout for
  the application, static output for the commercial page — and not the shared
  presentation rules
