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

The section that follows the first screen SHALL name the problem the product solves, and each
problem it names SHALL point to the step of the demonstration that answers it, in the
demonstration's own step names; one of them SHALL show the demonstration's before-and-after
bullet. It SHALL end by handing the reader on to how the product works.

After the assurance that nothing is invented, the page SHALL explain the career profile: that the
first matched resume starts it, that later answers are offered for it and the candidate chooses
what stays, that older resumes merge into it without anything being invented, and that it is on
the free plan and kept until the candidate deletes it. It SHALL NOT promise the profile is kept
forever.

The page's structured data SHALL list the product's features, with the number of translation
languages read from the catalog. Every generic link from the site into the application SHALL
carry the position it was followed from (masthead, hero, closing, footer), so each call to action
can be counted.

No article SHALL be a dead end: each SHALL link to two other articles in its own language and to
the home page's explanation of how the product works. Each problem in the problem section SHALL
link to the article that explains it. Internal links SHALL use the canonical form of the URL they
point at, with no trailing slash.

The template gallery SHALL show every template in the catalog, each as a panel drawn from a
rendering of the real template, and SHALL fail the build if a catalog template has no panel or a
panel names no catalog template. With scripting available it SHALL scroll on its own in an
endless loop that stops while the pointer rests on it or keyboard focus is inside it, and that
yields to the visitor's own scrolling; without scripting, or for a visitor who prefers reduced
motion, it SHALL be an ordinary scrollable row. Repeated panels that make the loop endless SHALL
be hidden from assistive technology and SHALL NOT be reachable by keyboard.

The page SHALL compare the product with writing the resume by hand and with a general chatbot,
row by row, stating only facts about each. The first screen's reassurances SHALL include that
every line comes from the candidate's own experience, and SHALL offer a way in for a visitor who
already has a resume.

The site SHALL publish one resume example page per catalog template, in each language, each
showing an invented candidate's resume in that template, labelled as invented, with the
template's ATS guarantees from the catalog and a way to start on that template; and an index of
them. Every page the site serves SHALL be listed in the sitemap, which SHALL be generated from
the site's route table. The site SHALL publish a plain-language summary for AI answer engines at
`/llms.txt` that states only what the product does.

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

#### Scenario: Each problem points back at the demonstration

- **WHEN** a visitor reads the problem section
- **THEN** each problem names the demonstration step that fixes it, using the step names shown in
  the demonstration

#### Scenario: The career profile is described without overpromising

- **WHEN** a visitor reads the career profile section
- **THEN** it states the profile is on the free plan and kept until they delete it, and makes no
  claim that it is kept forever

#### Scenario: A call to action can be counted by where it sits

- **WHEN** a visitor follows the hero's primary call to action
- **THEN** the application is opened with a parameter naming the hero as the origin

#### Scenario: A reader finishing an article has somewhere to go

- **WHEN** a reader reaches the end of any article
- **THEN** it links to two related articles in the same language and to how the product works

#### Scenario: Every template is on the page

- **WHEN** a template is added to or removed from the catalog
- **THEN** the build fails until the gallery has exactly one panel for each catalog template

#### Scenario: The gallery stops for the visitor

- **WHEN** a visitor rests the pointer on the moving gallery, or tabs into it
- **THEN** it stops, the panel under the pointer blurs and offers Select Template, and it resumes
  when the pointer or focus leaves

#### Scenario: Reduced motion, or no script

- **WHEN** the visitor prefers reduced motion, or scripting is unavailable
- **THEN** the gallery does not move by itself and is scrolled by hand like any row

#### Scenario: A searcher lands on a resume example

- **WHEN** a visitor opens the resume example for a job
- **THEN** they see an invented resume for that job in its template, labelled as an example, the
  template's ATS guarantees, and a link that starts them on that template

#### Scenario: The sitemap cannot miss a page

- **WHEN** a page is added to the route table
- **THEN** the sitemap lists it with its language alternates without a hand edit
