# marketing-site (delta)

## MODIFIED Requirements

### Requirement: A public commercial page explains and sells the product

The system SHALL serve a public page, reachable without authentication, that states what the
product does, how it works, and what it costs, and that offers a call to action leading into the
application. It SHALL be usable by a visitor who has never signed in and SHALL NOT require any
personal data to view.

The page SHALL present its argument in the order a visitor forms one: the problem the visitor has
before the capability that answers it, and the capability before the mechanism that implements it.

The page SHALL state each idea once. Where two bands would describe the same capability at
different levels of detail, they SHALL be one band — a reader meeting the same claim three times
reads it as a page that will not reach its point, not as thoroughness.

The page SHALL sell the product on the professional service it performs — reading a posting as a
hiring team does, interviewing the candidate about their experience, and writing to established
recruiter and parser conventions. It SHALL NOT lead on the guarantee that the system will not
fabricate experience: that guarantee is an engineering constraint of the pipeline and remains
enforced there, but stated as a headline it frames the product defensively and casts the category,
rather than the role, as the thing the candidate is deciding about.

Every claim the page makes SHALL describe behaviour the product actually has — the page SHALL NOT
state a customer, a count, a rating, or an outcome it cannot attribute to something the system
does.

#### Scenario: An anonymous visitor sees the product explained

- **WHEN** a visitor with no session opens the public page
- **THEN** the page renders the product's purpose, how it works, and its pricing without any
  sign-in prompt

#### Scenario: The call to action leads into the app

- **WHEN** the visitor activates the primary call to action
- **THEN** they are taken to the application, which owns sign-in and sign-up

#### Scenario: The problem is named before the solution is claimed

- **WHEN** a visitor reads the page from the top
- **THEN** they encounter the reason one resume cannot answer every posting before they encounter
  the page's account of how the product tailors one

#### Scenario: The question step is described by how little it asks

- **WHEN** the page describes the step where the candidate answers questions
- **THEN** it states the brevity and the low effort of that step — how few questions,
  answered in the candidate's own words, with nothing to prepare — and does not frame it as an
  examination the candidate must sit or prepare for

#### Scenario: The page is sold on the service, not on the guarantee

- **WHEN** the page's headline copy, section headings and calls to action are read
- **THEN** they describe the analysis, the interview and the writing conventions the product
  applies, and none of them is framed around what the system refuses to fabricate

#### Scenario: The page cites nothing it cannot attribute

- **WHEN** the page's copy is reviewed against the product's behaviour
- **THEN** every claim corresponds to something the system does, and the page carries no
  testimonial, customer name, user count, or rating

## ADDED Requirements

### Requirement: A paid plan card is rendered as a delta over the cheapest plan

The commercial page SHALL render each offered plan above the cheapest one as the difference
between it and that cheapest plan: one line naming what it inherits, then only the inclusions the
cheapest plan does not already carry. A reader comparing two cards SHALL NOT have to read past
repeated inclusions to find the ones that differ.

This SHALL be computed when the page is rendered. The plan catalog SHALL continue to describe every
plan absolutely, because it is also read by the meter and by the in-app plan picker, and a catalog
entry that is only meaningful relative to another plan is incomplete for both.

The line stating the allowance the meter enforces SHALL be rendered on every card, whether or not
the cheapest plan carries the same wording.

#### Scenario: A paid card lists only what it adds

- **WHEN** a plan other than the cheapest offered one is rendered
- **THEN** its card names what it inherits from the cheapest plan in one line, and lists only the
  inclusions the cheapest plan does not already carry

#### Scenario: The cheapest card still lists everything

- **WHEN** the cheapest offered plan is rendered
- **THEN** it lists its own inclusions in full and names no plan it inherits from

#### Scenario: The advertised allowance survives the deduplication

- **WHEN** a card omits an inclusion because the cheapest plan already carries it
- **THEN** the line stating the allowance the meter enforces is still rendered on that card

#### Scenario: The catalog is unchanged by the presentation

- **WHEN** the plan catalog is read by the meter or the in-app picker
- **THEN** every plan still states its inclusions in full

### Requirement: The product's distinctive steps are demonstrated, not only described

The commercial page SHALL show the three moments that distinguish the product — a job posting
broken into individually screenable requirements, the short set of questions answered in the
candidate's own words, and the match report that states which requirements are now evidenced and
which are still worth strengthening — as rendered illustrations of those surfaces, each accompanied
by one sentence of explanation.

The illustrations SHALL be static markup authored in the page, containing invented illustrative
content only. They SHALL NOT embed a screenshot, SHALL NOT contain any real candidate's resume
text, answers, or identity, and SHALL NOT require script to render.

#### Scenario: A visitor sees the requirement split, the questions, and the match report

- **WHEN** a visitor with no session reads the page
- **THEN** each of the three moments is shown as an illustration of the surface that performs it,
  captioned with a single explanatory sentence

#### Scenario: The illustrations carry no personal data

- **WHEN** the illustrations are inspected
- **THEN** their content is invented for the page, and no resume text, interview answer, or
  identity belonging to any account appears in the served HTML

#### Scenario: The illustrations render without script

- **WHEN** the page is rendered with scripting disabled
- **THEN** every illustration and its caption is present and legible

### Requirement: The commercial page carries its own visual identity

The commercial page SHALL define its own typography and surface treatment, scoped to the marketing
application, rather than inheriting the application's. It SHALL NOT modify the shared token
library, and a value it needs that the shared library does not provide SHALL be defined within the
marketing stylesheet.

The page SHALL request only the font resources it actually sets.

The page's brand colour SHALL be defined as a ramp of one hue whose steps differ only in
lightness. A step SHALL NOT be darkened across hue to satisfy a contrast floor.

Green set as text on a light ground SHALL use a step that meets its contrast floor. Where a
filled brand surface reproduces a reference value that does not meet its floor, the measured
ratio and the reason SHALL be recorded alongside the token.

#### Scenario: The marketing typeface does not reach the application

- **WHEN** the marketing page's typography is changed
- **THEN** the shared token library is unmodified and the application's typeface is unchanged

#### Scenario: No unused font is requested

- **WHEN** the page's font requests are compared against the families its stylesheet sets
- **THEN** every requested family is set by at least one rule, and no family is downloaded unused

#### Scenario: A contrast floor is met by lightness, not by changing the hue

- **WHEN** a brand colour is adjusted so that text set in it meets its contrast floor
- **THEN** the adjusted value holds the brand's hue, and differs from it only in lightness

#### Scenario: A reproduced value that misses its floor is recorded, not silently corrected

- **WHEN** a filled brand surface reproduces a reference value whose label does not meet 4.5:1
- **THEN** the measured ratio and the reason for keeping it are stated alongside the token, and the
  value is not quietly darkened

#### Scenario: No section label is rendered as a filled chip

- **WHEN** the page's section labels and sequence markers are rendered
- **THEN** they are set as type, and none is a filled pill carrying letterspaced uppercase over a
  coloured ground

#### Scenario: The page remains a single light theme

- **WHEN** a visitor with a dark system preference opens the page
- **THEN** the page renders in its declared light scheme, as it declares, rather than in a partially
  themed state
