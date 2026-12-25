# marketing-site (delta)

## MODIFIED Requirements

### Requirement: A public commercial page explains and sells the product

The system SHALL serve a public page, reachable without authentication, that states what the
product does, how it works, and what it costs, and that offers a call to action leading into the
application. It SHALL be usable by a visitor who has never signed in and SHALL NOT require any
personal data to view.

The page's first screen SHALL pair the headline and primary call to action with a demonstration
of the product: a looping sequence that shows a posting being read, its requirements assessed
against a resume, a question answered, and the matched resume produced. It SHALL open on the
finished resume, so the result is seen before the sequence that produces it. The demonstration SHALL
be built from markup and stylesheet only, with every line invented; it SHALL add no image, video
or second script. It SHALL NOT animate for a visitor who prefers reduced motion, and SHALL show
the finished result instead.

On a screen tall enough to hold it, the first screen SHALL fill the viewport under the masthead,
and the first downward scroll from the top SHALL land on the section below it, after which the
page SHALL scroll normally.

Below the explanation of how matching works and above the pricing, the page SHALL present what
comes after a matched resume — a cover letter, translation into another language, and editing,
templates and PDF export — each as a short item with a decorative illustration whose meaning is
also in its text. The number of translation languages SHALL be read from the catalog, not
written into the copy.

#### Scenario: An anonymous visitor sees the product explained

- **WHEN** a visitor with no session opens the public page
- **THEN** the page renders the product's purpose, how it works, and its pricing without any
  sign-in prompt

#### Scenario: The call to action leads into the app

- **WHEN** the visitor activates the primary call to action
- **THEN** they are taken to the application, which owns sign-in and sign-up

#### Scenario: The first screen shows the product working

- **WHEN** a visitor opens the public page
- **THEN** beside the headline they first see the finished, matched resume, and then the posting,
  the requirement assessment, a question and the matched resume in sequence, each labelled with
  its step

#### Scenario: A visitor who prefers reduced motion sees the result, still

- **WHEN** the visitor's system requests reduced motion
- **THEN** the demonstration does not animate and shows the finished, matched resume

#### Scenario: The first scroll moves past the hero, then scrolling is normal

- **WHEN** a visitor on a desktop screen scrolls down once from the top of the page
- **THEN** the section below the hero lands flush under the masthead, and further scrolling moves
  the page by the amount scrolled

#### Scenario: The page shows what comes after the match

- **WHEN** a visitor reads past how matching works
- **THEN** before the pricing they see the cover letter, translation, and editing and PDF export,
  each explained in a sentence

#### Scenario: The language count cannot drift from the product

- **WHEN** a language is added to or removed from the translation catalog
- **THEN** the page states the new count without its copy being edited
