## ADDED Requirements

### Requirement: Every published article opens with a figure of its mechanism

Each article published from a rulebook dimension SHALL render exactly one
figure, in both languages, showing the mechanism that article explains. The
figure SHALL appear after the lede and before the first body section, so the
answer to the reader's question is not displaced by an illustration.

The set of figures SHALL be bound to the set of articles in both directions: an
article without a figure is a build failure, and a figure without an article is
a build failure.

#### Scenario: An article carries its figure

- **WHEN** any of the seven articles is rendered, in either locale
- **THEN** the page contains exactly one article figure
- **AND** it is positioned between the lede and the first `<h2>` of the body

#### Scenario: A new rulebook dimension without a figure fails the build

- **WHEN** a dimension is added to the rulebook and its article is generated
- **AND** no figure is defined for that article
- **THEN** the test suite fails identifying the article that has no figure

#### Scenario: An orphaned figure fails the build

- **WHEN** a figure is defined for a key that no article publishes
- **THEN** the test suite fails identifying the figure that has no article

### Requirement: A figure is markup on the page's own tokens, never an image

An article figure SHALL be composed of elements styled by the site's stylesheet
using the existing design tokens. It SHALL NOT be a raster image, an `<img>`
element, an icon font, a sprite, or an SVG scene with a fixed internal
coordinate system.

The figure SHALL reflow with the article column and SHALL scale with the
reader's text size rather than with a drawing's internal geometry.

#### Scenario: No image request is introduced

- **WHEN** any article page is built
- **THEN** the page issues no image request for its figure
- **AND** the built site contains no raster asset added by this capability

#### Scenario: The figure reflows with the column

- **WHEN** an article is rendered at a narrow viewport
- **THEN** the figure's contents rewrap within the article column
- **AND** the figure does not cause the page to scroll horizontally

### Requirement: Motion is declared in the stylesheet and needs no script

All animation of an article figure SHALL be declared in the site stylesheet.
A figure SHALL NOT require script to reach its explanatory state, and SHALL NOT
introduce an inline `style` attribute, an inline `<style>` element, or a second
`<script>` element to any page.

Animated properties SHALL be limited to those the compositor can apply without
triggering layout.

#### Scenario: The one-script guarantee survives

- **WHEN** any article page is built
- **THEN** the page carries exactly one script element
- **AND** its body is byte-identical to the script on every other page

#### Scenario: The content security policy is not widened

- **WHEN** the site is built with article figures present
- **THEN** no page contains an inline `style` attribute or `<style>` element
- **AND** the deployed `script-src`, `style-src` and `img-src` directives are unchanged

### Requirement: A reader who asks for less motion still gets the explanation

Under a reduced motion preference an article figure SHALL render in its final,
explanatory state — the state the animation would have arrived at — with motion
suppressed. It SHALL NOT be hidden, SHALL NOT be replaced by alternative
content, and SHALL NOT rest in the state the animation begins from.

#### Scenario: Reduced motion yields the resolved figure

- **WHEN** an article is rendered with `prefers-reduced-motion: reduce` in force
- **THEN** the figure is present and shows its resolved, explanatory state
- **AND** no animation runs

#### Scenario: A figure that never animates still reads correctly

- **WHEN** a figure's animation does not run for any reason
- **THEN** the figure's resting appearance is its explanatory state

### Requirement: A figure states what it shows, in the language of the page

Each article figure SHALL carry an accessible name describing what the figure
shows, in the language of the page it appears on. The name SHALL describe the
mechanism depicted rather than announcing that an illustration is present, and
the figure's internal elements SHALL be hidden from assistive technology so it
is received as one picture rather than a stream of fragments.

Accessible names SHALL be keyed by article, so an article without a name in a
given locale is a build failure rather than an unlabelled figure.

#### Scenario: The figure is announced as one picture with meaning

- **WHEN** an article figure is reached by assistive technology
- **THEN** it is announced as a single image
- **AND** its name describes the mechanism the figure shows
- **AND** its internal elements are not announced individually

#### Scenario: A missing translation fails the build

- **WHEN** an article has an accessible name in one locale and not the other
- **THEN** the test suite fails identifying the article and the missing locale

### Requirement: A figure costs a stated, enforced budget

The markup and styles a figure adds SHALL NOT exceed 1.5 KB gzipped per article
page. The budget SHALL be asserted against built output, because the figure is
inline and is therefore paid for on every article view rather than cached once.

#### Scenario: An oversized figure fails the build

- **WHEN** an article page is built
- **AND** its figure adds more than 1.5 KB gzipped to that page
- **THEN** the test suite fails reporting the page and the measured size

### Requirement: A figure illustrates the rulebook, never a real person

Article figures SHALL depict invented content only, on the same basis as the
existing illustrations: a site whose promise is that it will not fabricate a
candidate's experience cannot illustrate itself with a real résumé. A figure
SHALL NOT contradict the claims of the article it accompanies.

#### Scenario: No personal data enters an illustration

- **WHEN** a figure depicts résumé or posting content
- **THEN** that content is invented for the page
- **AND** no personal data is introduced by this capability
