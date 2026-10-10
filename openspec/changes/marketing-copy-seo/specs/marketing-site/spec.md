# marketing-site (delta)

## MODIFIED Requirements

### Requirement: A public commercial page explains and sells the product

The system SHALL serve a public page, reachable without authentication, that states what the
product does, how it works, and what it costs, and that offers a call to action leading into the
application. It SHALL be usable by a visitor who has never signed in and SHALL NOT require any
personal data to view.

The page's first screen SHALL pair the headline and primary call to action with a demonstration
of the product. On every language's page the demonstration SHALL be the recorded walkthrough of
the product, served from the site itself, labelled in the page's language and saying so where its
narration is in another, which starts playing muted when the page loads, loops, and
offers the browser's own controls including sound. It SHALL NOT start on its own for a visitor who
prefers reduced motion, and SHALL show a still of the tailored result until played. While it is
playing and the first screen has been scrolled out of view, it SHALL remain visible in a small
player docked to a corner of the screen over every section, which the visitor can close; closing
it SHALL pause it and stop it from docking again during the visit. Where a page has no
recording, the demonstration SHALL be the looping markup sequence that shows a posting
being read, its requirements assessed against a resume, a question answered, and the matched
resume produced, opening on the finished resume, adding no image, video or second script, and not
animating for a visitor who prefers reduced motion.

On a screen tall enough to hold it, the first screen SHALL fill the viewport under the masthead,
and the first downward scroll from the top SHALL land on the section below it, after which the
page SHALL scroll normally.

#### Scenario: An anonymous visitor sees the product explained

- **WHEN** a visitor with no session opens the public page
- **THEN** the page renders the product's purpose, how it works, and its pricing without any
  sign-in prompt

#### Scenario: The call to action leads into the app

- **WHEN** the visitor activates the primary call to action
- **THEN** they are taken to the application, which owns sign-in and sign-up

#### Scenario: The walkthrough plays on arrival

- **WHEN** a visitor opens the page in any language
- **THEN** beside the headline the walkthrough is playing, muted, with controls to pause it and
  turn on sound

#### Scenario: The walkthrough follows the visitor down the page

- **WHEN** the walkthrough is playing and the visitor scrolls past the first screen
- **THEN** it continues playing in a small player docked to a corner, over whichever section is
  on screen, and returns to the first screen when the visitor scrolls back to it

#### Scenario: On a phone the walkthrough is seen in place first

- **WHEN** a visitor opens the page on a screen where the walkthrough starts below the fold
- **THEN** it does not dock until the visitor has scrolled past it

#### Scenario: The docked player does not cover the footer

- **WHEN** the visitor scrolls the footer into view while the player is docked
- **THEN** the player rises with the footer and stays above it

#### Scenario: The visitor closes the docked player

- **WHEN** the visitor closes the docked player
- **THEN** the video pauses, leaves the corner, and does not dock again during the visit

#### Scenario: A visitor who prefers reduced motion is not autoplayed

- **WHEN** the visitor's system requests reduced motion
- **THEN** the walkthrough shows its still and plays only when the visitor starts it, and the
  markup demonstration on a page without a recording does not animate

#### Scenario: A page without a recording shows the markup demonstration

- **WHEN** a visitor opens a page that has no recording
- **THEN** beside the headline they first see the finished, matched resume, and then the posting,
  the requirement assessment, a question and the matched resume in sequence, each labelled with
  its step

#### Scenario: The first scroll moves past the hero, then scrolling is normal

- **WHEN** a visitor on a desktop screen scrolls down once from the top of the page
- **THEN** the section below the hero lands flush under the masthead, and further scrolling moves
  the page by the amount scrolled

### Requirement: The page is statically rendered and crawlable

The commercial page SHALL deliver its content as HTML in the initial response — not assembled by
client-side script after load — and SHALL carry the document metadata search engines and link
previews consume: a title, a description, canonical link, and social preview tags.

Where the page carries a video, its structured data SHALL describe it as a `VideoObject` with a
name, description, thumbnail, upload date, duration and content URL, taken from the same values
the player uses. The video SHALL NOT begin downloading its media before the page has finished
loading. Every heading SHALL contain only its heading text; badges and other labels SHALL sit
outside it.

#### Scenario: Content is present without executing script

- **WHEN** the page's HTML response is inspected with scripting disabled
- **THEN** the product explanation and pricing are present in the markup

#### Scenario: Document metadata is served

- **WHEN** the page is fetched
- **THEN** its title, description, canonical URL, and social preview tags are present

#### Scenario: The walkthrough is described to search engines

- **WHEN** the English home page's structured data is read
- **THEN** it includes a `VideoObject` whose thumbnail and content URL are the files the player
  loads

#### Scenario: The video waits for the page

- **WHEN** a visitor opens the page
- **THEN** the video's media is not requested before the page's load event

#### Scenario: A template card's heading is its name

- **WHEN** the template gallery's headings are read
- **THEN** each heading's text is the template's name alone
