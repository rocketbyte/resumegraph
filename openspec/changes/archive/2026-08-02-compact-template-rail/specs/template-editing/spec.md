## MODIFIED Requirements

### Requirement: The rail chooses a template, then explains it, then reassures

The editor SHALL present the templates as a **chooser** — one card per offered template, showing
its name and a **miniature of that template's own layout**, with the selected one unmistakably
marked and an emphasised template distinguishable.

The chooser SHALL be **compact**: the cards SHALL be laid out several to a row rather than stacked
at document scale, so that the description and the guarantees below them remain reachable without
scrolling past the chooser.

Two templates SHALL NOT be depicted by the same miniature. A card's miniature SHALL depict the
template that card selects, so that templates are distinguishable without reading their names.

Beneath the chooser the editor SHALL describe the **selected** template, and SHALL state that
template's **page size** there. The page size SHALL NOT be repeated on every card.

The ATS guarantees SHALL be presented **last**, below the description, as a **disclosure that is
closed by default**. The disclosure SHALL be labelled with what it contains, and opening it SHALL
present the selected template's guarantees in full.

The chooser SHALL render the offered templates from the served list, in the order given, and SHALL
remain a list when only one template is offered.

The default template SHALL be selected for a resume that has never had one stored.

#### Scenario: The chooser shows what is offered, in order

- **WHEN** the editor opens
- **THEN** the chooser shows one card per offered template, in the served order

#### Scenario: The selected template is unmistakable

- **WHEN** a template is selected
- **THEN** its card is marked as selected and the description below the chooser is that template's

#### Scenario: Each card depicts the template it selects

- **WHEN** two templates are offered
- **THEN** each card carries a miniature of its own template's layout, and the two miniatures differ

#### Scenario: The chooser does not crowd out what follows it

- **WHEN** the offered templates are shown
- **THEN** the cards are laid out several to a row, and the description and the guarantees follow
  the chooser on the same screen

#### Scenario: The page size is stated once, with the selected template

- **WHEN** the rail is read
- **THEN** the selected template's page size appears with its description, and no card repeats it

#### Scenario: Reassurance comes last, and on demand

- **WHEN** the rail is read from top to bottom
- **THEN** the chooser comes first, the selected template's description next, and the ATS
  guarantees last, closed until they are asked for

#### Scenario: The guarantees are still readable in full

- **WHEN** the guarantees disclosure is opened
- **THEN** it lists every ATS guarantee the selected template states

#### Scenario: A new resume starts on the default template

- **WHEN** a resume that has never been edited is opened in the editor
- **THEN** the catalog's default template is selected
