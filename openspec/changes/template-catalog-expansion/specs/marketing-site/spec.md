## MODIFIED Requirements

### Requirement: The landing page shows a template gallery

The landing page SHALL show a gallery of resume templates, each panel naming its template, badging
the ones whose catalog entry declares format guarantees, and linking into the app with that
template chosen.

The gallery SHALL show the templates it has panels for, which MAY be a subset of the catalog: a
panel is hand-built markup held to the page's weight budget, and the app's own chooser offers
every template. A panel naming a template the catalog does not hold SHALL fail the build, and both
locales SHALL show the same templates.

#### Scenario: A template the app cannot open

- **WHEN** the gallery holds a panel whose id is not in the catalog
- **THEN** the build fails rather than rendering a card for a template nobody can choose

#### Scenario: A template the gallery does not show

- **WHEN** the catalog holds a template with no panel
- **THEN** the page renders without it, and the app's chooser still offers it
