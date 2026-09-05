## ADDED Requirements

### Requirement: The home page shows every template the product offers

The marketing home page SHALL render one preview panel for each template in the
`libs/core` catalog, in both languages, and SHALL render a panel for no template
that is not in the catalog.

Each panel SHALL show a filled résumé — a candidate name, a summary, at least
one dated role with bullets, and skills — so that a visitor sees a document
rather than an empty layout.

#### Scenario: Every catalog template appears

- **WHEN** the home page is built in either locale
- **THEN** it contains exactly one preview panel per template in the catalog
- **AND** each panel shows a name, a summary, a dated role, and skills

#### Scenario: A new template without a preview fails the build

- **WHEN** a template is added to the catalog in `libs/core`
- **AND** no preview is defined for it
- **THEN** the test suite fails naming the template that has no preview

#### Scenario: A preview for a removed template fails the build

- **WHEN** a preview exists for an id the catalog no longer contains
- **THEN** the test suite fails naming the preview that has no template

### Requirement: Previews are markup, and depict invented candidates only

A template preview SHALL be composed of elements styled by the site's stylesheet
on the existing design tokens. It SHALL NOT be a raster image, an `<img>`
element, a screenshot, or a PDF thumbnail.

Every candidate depicted SHALL be invented for the page. A preview SHALL NOT
contain a real person's résumé, a customer's data, or any personal data, and
SHALL NOT be presented as a testimonial or an endorsement.

#### Scenario: No image is introduced

- **WHEN** the home page is built
- **THEN** it contains no image element for the gallery
- **AND** the built site contains no raster asset added by this capability

#### Scenario: Previews are labelled as templates, not customers

- **WHEN** a visitor reads the gallery section
- **THEN** its heading and lede identify the panels as template previews
- **AND** no depicted candidate is described as a customer or a real person

### Requirement: Choosing a template opens the app on that template

Each panel SHALL offer an action that opens the application with that template
preselected, using the `template` query parameter the application already reads,
carrying the template's own catalog id.

#### Scenario: The action deep-links by id

- **WHEN** a visitor activates the action on a panel
- **THEN** the application opens with `template` set to that panel's catalog id

#### Scenario: Every link carries a valid id

- **WHEN** the home page is built
- **THEN** every gallery action links the configured application origin
- **AND** its `template` value is an id accepted by the catalog's id schema

### Requirement: The action does not require a pointer

The action SHALL be present in the markup for every panel and SHALL be reachable
without hovering. Any hover treatment SHALL be confined to environments that
support hovering, so that a touch visitor is never shown an obscured panel whose
action is hidden.

The action SHALL be focusable in document order and SHALL show a visible focus
indicator.

#### Scenario: Touch and keyboard reach the action

- **WHEN** the page is used on a touch device or by keyboard alone
- **THEN** the action on each panel is visible and can be activated
- **AND** no panel is obscured by a hover treatment

#### Scenario: Hover treatment is conditional

- **WHEN** the stylesheet applies the blur-and-dim treatment
- **THEN** that treatment is scoped to environments that support hover with a fine pointer

### Requirement: The gallery scrolls without script

The gallery SHALL scroll horizontally using the browser's own scrolling, and
SHALL NOT require script to scroll, to reveal panels, or to present the action.
No page SHALL gain a second script element, an inline `style` attribute, or an
inline `<style>` element from this capability.

#### Scenario: The one-script guarantee survives

- **WHEN** the home page is built in either locale
- **THEN** it carries exactly one script element
- **AND** its body is byte-identical to the script on every other page

#### Scenario: The gallery works with script unavailable

- **WHEN** the page is rendered with no script executed
- **THEN** every panel is reachable by scrolling and every action is usable

### Requirement: The gallery does not degrade the page it appears on

The gallery SHALL reserve its final dimensions before paint, so that it causes
no layout shift. It SHALL NOT be positioned so as to become the page's largest
contentful paint element. It SHALL NOT cause the page to scroll horizontally at
any viewport width. Its markup SHALL add no more than 6 KB gzipped to the home
page.

#### Scenario: No layout shift

- **WHEN** the home page loads
- **THEN** the gallery occupies its final height and panel dimensions from first paint

#### Scenario: The page never scrolls sideways

- **WHEN** the home page is viewed at any viewport width
- **THEN** horizontal scrolling occurs only inside the gallery's own container
- **AND** the page body does not scroll horizontally

#### Scenario: The weight budget is enforced

- **WHEN** the home page is built
- **AND** the gallery adds more than 6 KB gzipped to it
- **THEN** the test suite fails reporting the locale and the measured size

### Requirement: The gallery makes no structured-data claim about invented people

The gallery SHALL NOT emit structured data describing a depicted candidate as a
person, an employee, or the holder of any role, and SHALL NOT emit structured
data asserting a relationship the site does not have.

#### Scenario: No fabricated entity is published

- **WHEN** the home page is built
- **THEN** its structured data contains no entity describing a preview candidate
