## ADDED Requirements

### Requirement: The saved résumé is presented as a document with its provenance

The saved-résumé page SHALL identify, above the document, **what the résumé is
and what it was tailored for**: its name, the run's status, the target role and
company the run was made against, and **when the run last changed**, where the
run carries them.

The time SHALL be presented as **elapsed time** rather than as a date, because
the question it answers is which résumé is the current one. Where the run
carries no such time, the page SHALL omit the phrase rather than present a
placeholder or an unparsed value.

The page SHALL group the document's actions — exporting it, and opening it in
the editor — **with that identity**, rather than placing them loose above the
document.

The document itself SHALL be presented as a **page on a framed surface**,
consistent with how the editor presents the same résumé, so that one document
does not appear as two different objects across two screens.

Where the run carries no target role or company, the page SHALL omit them
rather than render an empty field or a placeholder.

#### Scenario: The page says what the résumé was tailored for

- **WHEN** a saved résumé whose run carries a target role and company is opened
- **THEN** the page names the role and the company above the document

#### Scenario: Missing provenance is omitted, not stubbed

- **WHEN** a run carries no target role or company
- **THEN** the page shows neither, and shows no placeholder in their place

#### Scenario: The page says when the résumé last changed

- **WHEN** a saved résumé whose run carries a last-changed time is opened
- **THEN** the page states how long ago that was, beside the posting it was
  tailored for

#### Scenario: A run with no last-changed time says nothing about one

- **WHEN** a run carries no last-changed time
- **THEN** the page omits the phrase entirely rather than showing a placeholder
  or an unparsed value

#### Scenario: The document's actions are grouped with its identity

- **WHEN** the page is rendered for a run that produced a résumé
- **THEN** exporting and opening the editor are presented together with the
  résumé's name and status, and not as loose controls above the document

### Requirement: The changes the writer made are shown beside the score

The saved-résumé page SHALL present the **changes the writer recorded for the
run**, so that the match score is accompanied by the evidence that produced it.

These changes SHALL be presented as **what was changed**, not as a claim that
each change is an improvement or that the list is complete. They are the
writer's own account of its work and the page SHALL NOT assert more than that.

The page SHALL also present **how many requirements were left unmet** — the
count of what the writer recorded as still missing — so that what the product
could not honestly ground is stated beside how well it scored.

The page SHALL also present **how much of the posting the résumé now evidences**
— the count of the posting's requirements the tailored résumé evidences, over
the number of requirements the posting was found to have — where the run carries
that measure. That measure SHALL be derived from the audit the run already
recorded, by the same rule that derives the post-tailoring score, so that the
count and the score can never disagree. Where the run carries no such measure,
the page SHALL present the count of recorded changes in its place.

No figure on this page SHALL be computed from the résumé's text. In particular
the page SHALL NOT present a count of how many of the posting's **keywords** the
résumé covers: the keywords the client is sent are capped for display, so such a
count would state a denominator that does not mean what a reader would take it
to mean, and deriving coverage by matching keyword text would state a precision
the product does not have.

Where a run records no changes or no missing requirements — including runs that
predate these being recorded — the page SHALL omit that presentation rather than
render an empty panel, a zero, or an error.

#### Scenario: The changes are shown with the score

- **WHEN** a saved résumé whose run recorded changes is opened
- **THEN** the page presents those changes alongside the match score

#### Scenario: What was not grounded is stated too

- **WHEN** a run recorded requirements it could not ground
- **THEN** the page states how many remain, beside the score

#### Scenario: How much of the posting is evidenced is stated

- **WHEN** a saved résumé whose run carries a requirement-coverage measure is
  opened
- **THEN** the page states how many of the posting's requirements the résumé
  evidences, out of how many there were

#### Scenario: A run with no audit falls back rather than showing half a figure

- **WHEN** a run carries no requirement-coverage measure
- **THEN** the page presents the count of recorded changes instead, and presents
  no count without its denominator

#### Scenario: No keyword-coverage figure is presented

- **WHEN** the page presents figures about the résumé's match
- **THEN** none of them is a count of the posting's keywords covered by the
  résumé, whatever keywords the run carries

#### Scenario: A run with no recorded changes shows no empty panel

- **WHEN** a run carries no recorded changes
- **THEN** the page omits that presentation entirely rather than showing an
  empty list, a zero, or an error

#### Scenario: The changes are not claimed to be verified

- **WHEN** the changes are presented
- **THEN** they are presented as what the writer changed, and the page makes no
  claim that each is an improvement or that the list is exhaustive

### Requirement: The commentary stays in view while the document is read

The score and the changes SHALL be presented in a **column that does not move
while the document is scrolled**, so that the reader can compare the résumé
against the account of what was done to it.

That column SHALL **reserve its own width**: the document SHALL NOT pass
underneath it at any width where the two are shown side by side.

Where the column's contents are taller than the screen, they SHALL remain
**reachable by scrolling within the column**, which SHALL NOT move the column
and SHALL NOT clip what does not fit.

Below the width at which the two can sit side by side, the column SHALL become
part of the page's normal flow rather than remaining pinned over it.

#### Scenario: The column does not move with the document

- **WHEN** the candidate scrolls the résumé
- **THEN** the score and the changes stay where they are

#### Scenario: The column never covers the document

- **WHEN** the page is viewed at any width where the document and the column sit
  side by side
- **THEN** the document is fully visible beside the column

#### Scenario: A long list stays reachable

- **WHEN** the recorded changes are taller than the screen
- **THEN** they are reachable by scrolling within the column, and none is
  clipped out of reach

#### Scenario: Narrow viewports stack rather than overlay

- **WHEN** the page is viewed too narrow for the two to sit side by side
- **THEN** the column joins the page's flow instead of floating over the
  document

## MODIFIED Requirements

### Requirement: A saved resume opens in its template and can be edited

A saved résumé SHALL be shown in the template stored for it, or in the catalog's
default template when none has been stored.

The saved-résumé page SHALL offer a way into the **editor** for that résumé,
named and addressed consistently with it, at an address of its own. That entry
SHALL be presented with the document's other actions, as required above.

The editor's address SHALL identify the run it edits, and MAY carry the template
being previewed, so that a chosen template survives a reload.

A run that has not produced a tailored résumé SHALL NOT be openable in the
editor; the page SHALL say what the run's status is instead.

#### Scenario: The stored template is used

- **WHEN** a saved résumé with a stored template is opened
- **THEN** it is shown in that template

#### Scenario: The editor is reachable from the résumé

- **WHEN** a saved résumé that produced a document is opened
- **THEN** the page offers a way into its editor, at that résumé's own address

#### Scenario: An unfinished run offers no editor

- **WHEN** a run that produced no tailored résumé is opened
- **THEN** the page offers no way into the editor and states the run's status
