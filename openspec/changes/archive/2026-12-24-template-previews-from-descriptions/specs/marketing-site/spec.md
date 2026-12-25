# marketing-site (delta)

## MODIFIED Requirements

### Requirement: Previews are markup, and depict invented candidates only

A template preview SHALL be the template's own read-only markup, rendered at build time from the
template's description by the template library's framework-free static renderer, and styled by
the template's own stylesheet. It SHALL NOT be a raster image, an `<img>` element, a screenshot, or
a PDF thumbnail. The static renderer's output SHALL be identical to the template's read-only React
render for the same resume, and a test SHALL assert this for every registered template.

Every candidate depicted SHALL be invented for the page. A preview SHALL NOT contain a real
person's resume, a customer's data, or any personal data, and SHALL NOT be presented as a
testimonial or an endorsement.

#### Scenario: No image is introduced

- **WHEN** the home page is built
- **THEN** it contains no image element for the gallery
- **AND** the built site contains no raster asset added by this capability

#### Scenario: Previews are labelled as templates, not customers

- **WHEN** a visitor reads the gallery section
- **THEN** its heading and lede identify the panels as template previews
- **AND** no depicted candidate is described as a customer or a real person

#### Scenario: A redesigned template's panel follows it

- **WHEN** a template's description or stylesheet changes
- **THEN** the next marketing build renders that template's panel from the changed description and
  stylesheet, with no change to marketing code

#### Scenario: The static render cannot drift from the template

- **WHEN** a kit change alters a template's read-only markup
- **THEN** the static renderer's parity test fails for that template until the static renderer
  matches

### Requirement: The gallery does not degrade the page it appears on

The gallery SHALL reserve its final dimensions before paint, so that it causes no layout shift. It
SHALL NOT be positioned so as to become the page's largest contentful paint element. It SHALL NOT
cause the page to scroll horizontally at any viewport width. Its markup SHALL add no more than
14 KB gzipped to a page. The templates' stylesheet SHALL be a separate file, linked only from pages
that show a preview, and SHALL NOT exceed 12 KB gzipped.

#### Scenario: No layout shift

- **WHEN** the home page loads
- **THEN** the gallery occupies its final height and panel dimensions from first paint

#### Scenario: The page never scrolls sideways

- **WHEN** the home page is viewed at any viewport width
- **THEN** horizontal scrolling occurs only inside the gallery's own container
- **AND** the page body does not scroll horizontally

#### Scenario: The weight budgets are enforced

- **WHEN** the site is built
- **AND** the gallery markup exceeds 14 KB gzipped, or the templates' stylesheet exceeds 12 KB
  gzipped
- **THEN** the test suite fails reporting the file or locale and the measured size

#### Scenario: Pages without a preview do not pay for one

- **WHEN** a page that shows no preview is built
- **THEN** it does not link the templates' stylesheet
- **AND** the site stylesheet contains no template preview rules
