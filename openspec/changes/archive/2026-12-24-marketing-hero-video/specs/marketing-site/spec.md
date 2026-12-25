# marketing-site (delta)

## MODIFIED Requirements

### Requirement: A public commercial page explains and sells the product

The system SHALL serve a public page, reachable without authentication, that states what the
product does, how it works, and what it costs, and that offers a call to action leading into the
application. It SHALL be usable by a visitor who has never signed in and SHALL NOT require any
personal data to view.

The page's first screen SHALL pair the headline and primary call to action with a demonstration
of the product. On the English page the demonstration SHALL be a recorded walkthrough of the
product, served from the site itself, which starts playing muted when the page loads, loops, and
offers the browser's own controls including sound. It SHALL NOT start on its own for a visitor who
prefers reduced motion, and SHALL show a still of the tailored result until played. While it is
playing and the first screen has been scrolled out of view, it SHALL remain visible in a small
player docked to a corner of the screen over every section, which the visitor can close; closing
it SHALL pause it and stop it from docking again during the visit. Where no recording exists for
the page's language, the demonstration SHALL be the looping markup sequence that shows a posting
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

- **WHEN** a visitor opens the English page
- **THEN** beside the headline the walkthrough is playing, muted, with controls to pause it and
  turn on sound

#### Scenario: The walkthrough follows the visitor down the page

- **WHEN** the walkthrough is playing and the visitor scrolls past the first screen
- **THEN** it continues playing in a small player docked to a corner, over whichever section is
  on screen, and returns to the first screen when the visitor scrolls back to it

#### Scenario: The visitor closes the docked player

- **WHEN** the visitor closes the docked player
- **THEN** the video pauses, leaves the corner, and does not dock again during the visit

#### Scenario: A visitor who prefers reduced motion is not autoplayed

- **WHEN** the visitor's system requests reduced motion
- **THEN** the walkthrough shows its still and plays only when the visitor starts it, and the
  markup demonstration on a page without a recording does not animate

#### Scenario: A page without a recording shows the markup demonstration

- **WHEN** a visitor opens a page whose language has no recording
- **THEN** beside the headline they first see the finished, matched resume, and then the posting,
  the requirement assessment, a question and the matched resume in sequence, each labelled with
  its step

#### Scenario: The first scroll moves past the hero, then scrolling is normal

- **WHEN** a visitor on a desktop screen scrolls down once from the top of the page
- **THEN** the section below the hero lands flush under the masthead, and further scrolling moves
  the page by the amount scrolled
