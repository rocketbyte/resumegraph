# marketing-site Specification

## Purpose

TBD - created by archiving change public-marketing-site. Update Purpose after archive.

## Requirements

### Requirement: A public commercial page explains and sells the product

The system SHALL serve a public page, reachable without authentication, that states what the
product does, how it works, and what it costs, and that offers a call to action leading into the
application. It SHALL be usable by a visitor who has never signed in and SHALL NOT require any
personal data to view.

The page SHALL present its argument in the order a visitor forms one: the problem the visitor has
before the capability that answers it, and the capability before the mechanism that implements it.

The page SHALL state each idea once. Where two bands would describe the same capability at
different levels of detail, they SHALL be one band — a reader meeting the same claim three times
reads it as a page that will not reach its point, not as thoroughness.

The page SHALL sell the product on the professional service it performs — reading a posting as a
hiring team does, interviewing the candidate about their experience, and writing to established
recruiter and parser conventions. It SHALL NOT lead on the guarantee that the system will not
fabricate experience: that guarantee is an engineering constraint of the pipeline and remains
enforced there, but stated as a headline it frames the product defensively and casts the category,
rather than the role, as the thing the candidate is deciding about.

Every claim the page makes SHALL describe behaviour the product actually has — the page SHALL NOT
state a customer, a count, a rating, or an outcome it cannot attribute to something the system
does.

#### Scenario: An anonymous visitor sees the product explained

- **WHEN** a visitor with no session opens the public page
- **THEN** the page renders the product's purpose, how it works, and its pricing without any
  sign-in prompt

#### Scenario: The call to action leads into the app

- **WHEN** the visitor activates the primary call to action
- **THEN** they are taken to the application, which owns sign-in and sign-up

#### Scenario: The problem is named before the solution is claimed

- **WHEN** a visitor reads the page from the top
- **THEN** they encounter the reason one resume cannot answer every posting before they encounter
  the page's account of how the product tailors one

#### Scenario: The question step is described by how little it asks

- **WHEN** the page describes the step where the candidate answers questions
- **THEN** it states the brevity and the low effort of that step — how few questions,
  answered in the candidate's own words, with nothing to prepare — and does not frame it as an
  examination the candidate must sit or prepare for

#### Scenario: The page is sold on the service, not on the guarantee

- **WHEN** the page's headline copy, section headings and calls to action are read
- **THEN** they describe the analysis, the interview and the writing conventions the product
  applies, and none of them is framed around what the system refuses to fabricate

#### Scenario: The page cites nothing it cannot attribute

- **WHEN** the page's copy is reviewed against the product's behaviour
- **THEN** every claim corresponds to something the system does, and the page carries no
  testimonial, customer name, user count, or rating

### Requirement: Pricing is generated from the plan catalog

The commercial page's plan names, taglines, prices, billing terms, and inclusions SHALL be derived
from the shared plan catalog rather than authored as page copy, so the page cannot state a price or
an allowance the product does not honor. Plans SHALL be presented in the catalog's price-ascending
order, and the plan the catalog marks as featured SHALL be the one the page emphasizes — the page
SHALL NOT choose an ordering or an emphasis of its own.

The pricing section SHALL present only plans the catalog has **not retired**, so a visitor is never shown a plan
they cannot buy. Where a plan defines several billing terms, the section SHALL present its default
term's price and SHALL state that other terms exist and where they are chosen, rather than
implying the default is the only price.

The section SHALL cover **on-demand credits** alongside subscription plans, stating the catalog's
unit price and what a credit grants, and SHALL make clear which entries recur and which are a
single charge. Because the commercial page is statically rendered, it SHALL NOT present a live
quantity calculator; it SHALL state the unit price and lead the visitor to the application's plan
selection page, rather than rendering a control that cannot compute.

Every price-bearing figure the section shows — including a term's saving — SHALL be the catalog's
derived value rather than authored text.

The call to action SHALL lead a visitor to the point of purchase for the entry they chose, and
SHALL identify that entry to the application so the choice is not lost in transit. The commercial
page SHALL NOT itself start a checkout, because it holds no session and does not know who the
visitor is.

#### Scenario: Advertised plans match the catalog

- **WHEN** the pricing section is rendered
- **THEN** every plan's name, tagline, price, term, and inclusions are the catalog's values

#### Scenario: A catalog change reaches the page without editing copy

- **WHEN** a plan's price or inclusions change in the catalog
- **THEN** the rendered page reflects the change with no edit to the page's content

#### Scenario: Retired plans are not advertised

- **WHEN** the pricing section is rendered while the catalog holds a retired plan
- **THEN** that plan does not appear

#### Scenario: Other terms are acknowledged, not hidden

- **WHEN** a plan defining several terms is rendered
- **THEN** its default term's price is shown together with a statement that other terms are
  available and where to choose them

#### Scenario: Plans are ordered cheapest first

- **WHEN** the pricing section is rendered
- **THEN** the plans appear in the catalog's price-ascending order

#### Scenario: Emphasis comes from the catalog

- **WHEN** the catalog marks a different plan as featured
- **THEN** the page emphasizes that plan, with no change to the page's rendering code

#### Scenario: Credits appear with their unit price and grant

- **WHEN** the pricing section is rendered
- **THEN** on-demand credits are shown with the catalog's unit price and what one credit grants

#### Scenario: The static page renders no calculator

- **WHEN** the pricing section presents on-demand credits
- **THEN** it states the unit price and links to the application's plan selection page, and
  presents no quantity control it cannot compute

#### Scenario: Recurring and one-time are distinguishable

- **WHEN** a visitor reads the pricing section
- **THEN** each entry states whether it is a recurring charge or a single charge

#### Scenario: A saving shown here is the derived one

- **WHEN** the pricing section presents a term as cheaper
- **THEN** the figure shown is the catalog's derived saving, not authored text

#### Scenario: The call to action carries the chosen entry

- **WHEN** a visitor selects a plan's or a product's call to action
- **THEN** they are sent to the application's plan selection page for that specific entry

#### Scenario: The page starts no checkout

- **WHEN** a visitor selects a plan's call to action
- **THEN** they are sent to the application to sign in and purchase, and no checkout is created
  from the commercial page

#### Scenario: The destination names only a catalog entry

- **WHEN** a call-to-action destination is built
- **THEN** it identifies a catalog entry and carries no visitor identity, amount, or tracking
  parameter

### Requirement: The page is statically rendered and crawlable

The commercial page SHALL deliver its content as HTML in the initial response — not assembled by
client-side script after load — and SHALL carry the document metadata search engines and link
previews consume: a title, a description, canonical link, and social preview tags.

#### Scenario: Content is present without executing script

- **WHEN** the page's HTML response is inspected with scripting disabled
- **THEN** the product explanation and pricing are present in the markup

#### Scenario: Document metadata is served

- **WHEN** the page is fetched
- **THEN** its title, description, canonical URL, and social preview tags are present

### Requirement: The commercial surface holds no session and no personal data

The commercial page SHALL NOT authenticate, SHALL NOT read or write the application's session
storage, and SHALL NOT collect personal data. It SHALL be served from an origin separate from the
application's.

#### Scenario: No authentication happens on the public page

- **WHEN** the public page loads
- **THEN** no sign-in occurs and no session token is read or written

#### Scenario: The surfaces are origin-separated

- **WHEN** the two properties are served
- **THEN** the commercial page and the application are on different origins

### Requirement: The privacy policy states the retention schedule and every user's rights

The privacy policy, in every locale the site publishes, SHALL state:

- how long each kind of data is kept, including what is kept after account deletion, why,
  and for how long;
- the legal basis for each use;
- that every user, wherever they live, can access, export, correct and delete their data in
  the product, and can restrict or object by writing to the privacy contact, with the
  response time;
- where data is processed, and the safeguard for international transfers;
- the minimum age;
- the right to complain to a data-protection authority.

It SHALL name every processor in the core `PROCESSORS` list. It SHALL describe the in-product
deletion and export controls as they exist.

#### Scenario: The processors are named

- **WHEN** the English and Spanish privacy pages are built
- **THEN** each names every processor in `PROCESSORS`

#### Scenario: Retention periods are stated

- **WHEN** the privacy page is read
- **THEN** it states the 30-day export expiry, the 10-year financial-record hold after
  deletion, and that uploaded files are not kept

### Requirement: The terms state what deleting an account does

The terms of service SHALL state that deleting an account is immediate and final. They SHALL
state that unused credits and the rest of a paid period are forfeited, except where local
law requires otherwise, and that a live subscription is cancelled. They SHALL also state the
minimum age.

#### Scenario: Deletion effects are in the terms

- **WHEN** the English and Spanish terms pages are built
- **THEN** each states that deletion cancels a subscription and forfeits unused credits

### Requirement: A paid plan card is rendered as a delta over the cheapest plan

The commercial page SHALL render each offered plan above the cheapest one as the difference
between it and that cheapest plan: one line naming what it inherits, then only the inclusions the
cheapest plan does not already carry. A reader comparing two cards SHALL NOT have to read past
repeated inclusions to find the ones that differ.

This SHALL be computed when the page is rendered. The plan catalog SHALL continue to describe every
plan absolutely, because it is also read by the meter and by the in-app plan picker, and a catalog
entry that is only meaningful relative to another plan is incomplete for both.

The line stating the allowance the meter enforces SHALL be rendered on every card, whether or not
the cheapest plan carries the same wording.

#### Scenario: A paid card lists only what it adds

- **WHEN** a plan other than the cheapest offered one is rendered
- **THEN** its card names what it inherits from the cheapest plan in one line, and lists only the
  inclusions the cheapest plan does not already carry

#### Scenario: The cheapest card still lists everything

- **WHEN** the cheapest offered plan is rendered
- **THEN** it lists its own inclusions in full and names no plan it inherits from

#### Scenario: The advertised allowance survives the deduplication

- **WHEN** a card omits an inclusion because the cheapest plan already carries it
- **THEN** the line stating the allowance the meter enforces is still rendered on that card

#### Scenario: The catalog is unchanged by the presentation

- **WHEN** the plan catalog is read by the meter or the in-app picker
- **THEN** every plan still states its inclusions in full

### Requirement: The product's distinctive steps are demonstrated, not only described

The commercial page SHALL show the three moments that distinguish the product — a job posting
broken into individually screenable requirements, the short set of questions answered in the
candidate's own words, and the match report that states which requirements are now evidenced and
which are still worth strengthening — as rendered illustrations of those surfaces, each accompanied
by one sentence of explanation.

The illustrations SHALL be static markup authored in the page, containing invented illustrative
content only. They SHALL NOT embed a screenshot, SHALL NOT contain any real candidate's resume
text, answers, or identity, and SHALL NOT require script to render.

#### Scenario: A visitor sees the requirement split, the questions, and the match report

- **WHEN** a visitor with no session reads the page
- **THEN** each of the three moments is shown as an illustration of the surface that performs it,
  captioned with a single explanatory sentence

#### Scenario: The illustrations carry no personal data

- **WHEN** the illustrations are inspected
- **THEN** their content is invented for the page, and no resume text, interview answer, or
  identity belonging to any account appears in the served HTML

#### Scenario: The illustrations render without script

- **WHEN** the page is rendered with scripting disabled
- **THEN** every illustration and its caption is present and legible

### Requirement: The commercial page carries its own visual identity

The commercial page SHALL define its own typography and surface treatment, scoped to the marketing
application, rather than inheriting the application's. It SHALL NOT modify the shared token
library, and a value it needs that the shared library does not provide SHALL be defined within the
marketing stylesheet.

The page SHALL request only the font resources it actually sets.

The page's brand colour SHALL be defined as a ramp of one hue whose steps differ only in
lightness. A step SHALL NOT be darkened across hue to satisfy a contrast floor.

Green set as text on a light ground SHALL use a step that meets its contrast floor. Where a
filled brand surface reproduces a reference value that does not meet its floor, the measured
ratio and the reason SHALL be recorded alongside the token.

#### Scenario: The marketing typeface does not reach the application

- **WHEN** the marketing page's typography is changed
- **THEN** the shared token library is unmodified and the application's typeface is unchanged

#### Scenario: No unused font is requested

- **WHEN** the page's font requests are compared against the families its stylesheet sets
- **THEN** every requested family is set by at least one rule, and no family is downloaded unused

#### Scenario: A contrast floor is met by lightness, not by changing the hue

- **WHEN** a brand colour is adjusted so that text set in it meets its contrast floor
- **THEN** the adjusted value holds the brand's hue, and differs from it only in lightness

#### Scenario: A reproduced value that misses its floor is recorded, not silently corrected

- **WHEN** a filled brand surface reproduces a reference value whose label does not meet 4.5:1
- **THEN** the measured ratio and the reason for keeping it are stated alongside the token, and the
  value is not quietly darkened

#### Scenario: No section label is rendered as a filled chip

- **WHEN** the page's section labels and sequence markers are rendered
- **THEN** they are set as type, and none is a filled pill carrying letterspaced uppercase over a
  coloured ground

#### Scenario: The page remains a single light theme

- **WHEN** a visitor with a dark system preference opens the page
- **THEN** the page renders in its declared light scheme, as it declares, rather than in a partially
  themed state

### Requirement: The commercial site publishes a privacy policy and terms of service

The system SHALL serve a privacy policy and a terms of service as public pages on the commercial
origin, reachable without authentication and linked from every page of the site including
themselves.

Both SHALL be static and session-free on the same terms as the front page: no authentication, no
form, no personal data required to read them, and no script.

#### Scenario: Both documents are reachable from anywhere on the site

- **WHEN** a visitor with no session opens any page of the commercial site
- **THEN** links to the privacy policy and to the terms of service are present on that page

#### Scenario: The documents collect nothing themselves

- **WHEN** either document is served
- **THEN** it renders complete without script, carries no form and no authentication, and requires
  no personal data to read

### Requirement: The privacy policy describes present behaviour, not intended behaviour

The privacy policy SHALL describe what the system does at the time it is served. It SHALL NOT
describe a control, a retention window, or a deletion mechanism that is not implemented.

Where a capability is planned but absent, the policy SHALL state the present arrangement instead —
so that landing the capability amends the policy, rather than the policy having quietly misdescribed
the product until it did.

#### Scenario: No unimplemented control is described

- **WHEN** the policy describes how a person removes their data
- **THEN** it describes the mechanism that exists at that time, and describes no self-serve control
  that the application does not provide

#### Scenario: Landing a retention capability amends the policy

- **WHEN** an automated retention window or a self-serve deletion path is implemented
- **THEN** the policy is amended in the same change that implements it

### Requirement: The parties that receive personal data are named

The privacy policy SHALL name each external party that receives personal data in the course of
providing the service, and SHALL state what each one receives.

The model provider SHALL be named explicitly, because resume text and interview answers are
transmitted to it to produce the output, and that is the most material disclosure the product owes.

Where a stated constraint is enforced in code — such as the observability boundary carrying no
payloads and no free-text attributes, with the account identifier as the only identifier
transmitted — the policy SHALL describe that constraint as it is enforced.

#### Scenario: The model provider is disclosed

- **WHEN** the privacy policy is read
- **THEN** the provider that receives resume text and interview answers in order to produce the
  rewrite is named, together with what it receives

#### Scenario: The observability boundary is described as enforced

- **WHEN** the policy describes error and performance reporting
- **THEN** it states that no resume text, job posting text or interview answer is transmitted, and
  that the account identifier is the only identifier that leaves the runtime

### Requirement: The terms state the product's guarantee and its limits

The terms of service SHALL state the grounding guarantee the pipeline enforces — that a rewrite
draws only on the source resume and the candidate's confirmed answers, and reports a requirement it
cannot cover rather than writing it in.

The terms SHALL state plainly what the product does not do, including that it does not apply for
roles on the candidate's behalf and promises no interview or offer.

#### Scenario: The guarantee appears where it binds

- **WHEN** the terms are read
- **THEN** they state the two sources a rewrite may draw on, and that anything not covered by them
  is reported rather than written into the document

#### Scenario: No outcome is promised

- **WHEN** the terms are read
- **THEN** they state that the product promises no interview, offer or hiring outcome

### Requirement: The commercial site publishes the affiliate programme's terms

The system SHALL serve a public page describing the affiliate programme, reachable without
authentication and linked from the primary navigation of every page on the commercial site.

The page SHALL state the attribution window, the rate earned by a referral that converts inside
that window, the rate earned by one that converts outside it, and for how long each is paid.

#### Scenario: A prospective affiliate can read the terms before committing

- **WHEN** a visitor with no session opens the affiliate page
- **THEN** it states each tier's window in days, each tier's rate, the rate after the last window,
  and the duration each is paid for

#### Scenario: The headline cannot contradict the rates

- **WHEN** a commission tier is repriced
- **THEN** the headline and the rate cards state the new figure without either being edited

#### Scenario: The programme is reachable from the menu

- **WHEN** any page of the commercial site is rendered
- **THEN** its primary navigation links the affiliate page

### Requirement: Commission figures are derived from the plan catalog

Any monetary illustration on the affiliate page SHALL be computed from the shared plan catalog
rather than authored as copy, so that a price change moves the illustration with it.

The affiliate page and the pricing page SHALL NOT be able to quote different money for the same
plan.

#### Scenario: A catalog price change reaches the illustration

- **WHEN** a plan's price changes in the catalog
- **THEN** the affiliate page's worked example reflects the new price with no copy edit

#### Scenario: The illustration names the plan it is computed from

- **WHEN** the worked example is rendered
- **THEN** it identifies the plan and billing term whose price it is derived from

### Requirement: The page states the programme's current operating reality

The affiliate page SHALL describe the arrangement as it currently operates. It SHALL NOT describe a
partner dashboard, a self-serve link generator, or real-time reporting that the system does not
provide.

While the product is not charging for subscriptions, the page SHALL say so, because a commission
expressed as a percentage of payments is worth nothing until payments are taken.

#### Scenario: No unbuilt affiliate tooling is described

- **WHEN** the page describes how an affiliate joins and is tracked
- **THEN** it describes only mechanisms that exist, and promises no dashboard or self-serve link
  generation

#### Scenario: The billing state is disclosed

- **WHEN** billing is not enabled for subscriptions
- **THEN** the affiliate page states that no commission accrues yet

### Requirement: The commercial site is served in English and Spanish

Every page of the commercial site SHALL be available in both English and Spanish. The Spanish
pages SHALL be served under an `/es/` prefix with Spanish path segments, and SHALL declare Spanish
as their document language.

The site MAY send a first-time visitor to the language their browser prefers, and SHALL do so
only from the site root. Every other URL SHALL serve the page it names, whatever language the
visitor's browser prefers — a deep link that redirects breaks a shared URL, and it is what makes a
language-detecting site uncrawlable.

No URL SHALL vary the content it serves by request header. Where a preference is applied it SHALL
be applied by the client after the page is served, so that each URL remains one document for a
crawler, which sends no language preference and therefore reaches the default.

An explicit choice SHALL take precedence over a detected one, and SHALL persist, so the site never
overrides a decision the visitor has already made.

#### Scenario: Both languages are reachable at stable URLs

- **WHEN** a visitor opens a page in either language
- **THEN** that page is served in that language, and its document language attribute matches

#### Scenario: A deep link is never redirected

- **WHEN** a visitor opens any URL other than the root, with any browser language
- **THEN** they are served the page that URL names

#### Scenario: A crawler reaches every page

- **WHEN** a client that expresses no language preference requests any URL
- **THEN** it receives that URL's own document

#### Scenario: An explicit choice outlives the detected one

- **WHEN** a visitor whose browser prefers one language chooses the other
- **THEN** that choice is applied on their subsequent visits to the root

### Requirement: A visitor can switch language without losing their place

Every page SHALL offer a control that switches to the same page in the other language, labelled
with the language it switches to.

The control SHALL link the counterpart page, never the other language's home page.

#### Scenario: The toggle preserves the page

- **WHEN** a visitor activates the language control on any page
- **THEN** they arrive at the same page in the other language

### Requirement: The two languages are declared as one cluster

Each page SHALL carry a self-referencing canonical, an alternate for each language including
itself, and an `x-default`. The alternates SHALL be reciprocal: the set of URLs declared by a page
SHALL be identical to the set declared by its counterpart.

The URL of every page in every language SHALL come from a single source used by the canonical, the
alternates, the language control and the sitemap alike.

#### Scenario: Alternates are reciprocal

- **WHEN** the alternates of a page and of its counterpart are compared
- **THEN** both declare the same set of URLs

#### Scenario: The sitemap declares the same pairing

- **WHEN** the sitemap is read
- **THEN** every page in both languages appears, each declaring the same alternates as its page

### Requirement: A locale is a bundle of strings, not a second implementation

The page renderers SHALL be written once and parameterised by locale. A language SHALL NOT be
served by a duplicated renderer.

Every string a renderer emits SHALL come from the locale bundle, including the short structural
strings inside controls — a page whose prose is translated while its controls are not is a worse
outcome than an untranslated page.

#### Scenario: One renderer serves both languages

- **WHEN** a section is rendered in either language
- **THEN** it is produced by the same renderer, given a different locale bundle

#### Scenario: No English falls through into a Spanish page

- **WHEN** the Spanish pages are rendered
- **THEN** no string authored for the English locale appears in them

#### Scenario: A locale cannot be partially defined

- **WHEN** a locale bundle is missing a string another locale defines
- **THEN** the build fails rather than rendering the missing value

### Requirement: The commercial site loads no third-party resource

Every page of the commercial site SHALL be served entirely from its own origin. No page SHALL
request a script, stylesheet, font, image or beacon from another host.

Where the site states this property to visitors, that statement SHALL be verified against the
served pages rather than trusted.

#### Scenario: No page reaches another origin

- **WHEN** any page of the commercial site is inspected
- **THEN** every resource it references is served from the site's own origin

#### Scenario: The privacy claim is checked against the pages

- **WHEN** the privacy policy states that the site makes no third-party request
- **THEN** that statement is asserted against the served pages

### Requirement: Fonts are subset, self-hosted and preloaded

The site SHALL serve only the font subsets its languages require, and SHALL preload only the faces
that render above the fold. A preloaded font SHALL be declared `crossorigin`, or the browser
fetches it twice.

Every face the stylesheet declares SHALL be present in the deployed artifact.

#### Scenario: Only required subsets ship

- **WHEN** the shipped font files are listed
- **THEN** each belongs to a subset the site's languages require

#### Scenario: A declared face is a shipped face

- **WHEN** the font stylesheet declares a source
- **THEN** that file exists in the artifact

### Requirement: Every page carries complete social metadata

Every page SHALL declare an Open Graph type, title, description and image, and a Twitter card
type. The image SHALL be referenced by absolute URL, SHALL declare its dimensions, and SHALL exist
in the deployed artifact.

#### Scenario: A shared link renders a card

- **WHEN** any page is shared to a service that reads Open Graph metadata
- **THEN** it finds a title, a description and a resolvable image of declared size

#### Scenario: The image is not relative

- **WHEN** a page's social image is declared
- **THEN** it is an absolute URL

### Requirement: Each page is served at exactly one URL, with correct caching

The hosting configuration SHALL serve each page at a single URL, without a trailing-slash variant.

The built artifact SHALL resolve every internal link on any static host, without depending on a
host feature that rewrites or extends request paths. Every page reachable by an extensionless link
SHALL be emitted where a plain static server finds it.

Fingerprinted assets SHALL be cached immutably. HTML SHALL NOT be cached without revalidation,
because it carries the fingerprinted asset names and a stale page references files that no longer
exist.

The site SHALL send a content security policy consistent with a site that executes no script, and
SHALL serve a `noindex` error page for unknown paths.

#### Scenario: Internal links resolve without host rewriting

- **WHEN** the built artifact is served by a static host that performs no path rewriting
- **THEN** every internal link on every page resolves to a document

#### Scenario: One URL per page

- **WHEN** the hosting configuration is read
- **THEN** clean URLs are enabled and the trailing-slash variant is not served

#### Scenario: HTML revalidates and assets do not

- **WHEN** the cache headers are read
- **THEN** fingerprinted assets are immutable and HTML must revalidate

#### Scenario: An unknown path does not compete in search

- **WHEN** an unknown path is requested
- **THEN** the error page served is marked `noindex` and links back into the site

### Requirement: The commercial site publishes the product's resume rulebook

The site SHALL publish the resume standards the product writes to, as articles reachable without
authentication in every language the site serves, and linked from the primary navigation.

The section SHALL be named for what a reader is looking for rather than for its source: the
navigation entry and the section's own heading SHALL read as a blog, while the articles state that
their content is the product's rulebook.

The section's landing page SHALL list every article, each with enough of a summary to choose
between them.

Each article SHALL correspond to one dimension of the rulebook and SHALL state the rules of that
dimension together with the reason each is applied.

An article SHALL be written as an article: prose in titled sections that answers the question a
reader arrived with, before it presents the rules as reference. The rules SHALL follow the
explanation rather than open the page — a page that opens with a rule list reads as a
specification, which is not what somebody arriving from a search came to read.

#### Scenario: Each article carries the date it was last written

- **WHEN** an article is rendered
- **THEN** it shows the date it was last updated, in the reader's language, and publishes that same
  date as its structured `datePublished` and `dateModified`

#### Scenario: The article answers before it references

- **WHEN** an article is rendered
- **THEN** its prose sections appear before the verbatim rule list

#### Scenario: A visitor can read the standards the product applies

- **WHEN** a visitor with no session opens an article
- **THEN** it states the rules of one dimension, each with its rationale

#### Scenario: The landing page lists the articles

- **WHEN** a visitor opens the section's landing page in either language
- **THEN** it lists every article in that language, each with a summary

#### Scenario: The articles are reachable in both languages

- **WHEN** the site is served in either language
- **THEN** every article exists in that language at its own URL, and is linked from the navigation

### Requirement: Published guidance is generated from the rulebook the system applies

Article content SHALL be rendered from the same rulebook the tailoring pipeline is given. A rule
SHALL be published in the words the rulebook states it in, not paraphrased.

Publication SHALL be exhaustive and closed in both directions: every rule the system applies SHALL
appear, and nothing that is not a rule the system applies SHALL be published as one.

A rule added to or removed from the rulebook SHALL change the published articles without any
edit to them.

#### Scenario: Nothing is published that the system does not apply

- **WHEN** the statements published across all articles are compared with the rulebook
- **THEN** every published statement is a statement the rulebook contains

#### Scenario: Nothing the system applies is left unpublished

- **WHEN** the rulebook is compared with the published articles
- **THEN** every rule appears in exactly one article

#### Scenario: A rulebook change reaches the blog with no copy edit

- **WHEN** a rule is added to the rulebook under an existing dimension
- **THEN** it appears in that dimension's article on the next build

#### Scenario: A translation cannot silently go missing

- **WHEN** a rule has no rendering in a language the site serves
- **THEN** the build or its tests fail rather than publishing that language incomplete

### Requirement: A claim about the world is cited, or it is not published

An article MAY carry evidence from outside the product. Where it does, every such passage SHALL be
supported by a named source with a resolvable address, and that source SHALL be shown to the
reader.

Absence of external evidence SHALL be the default. An article SHALL NOT be padded with
unattributed assertion in order to appear substantial.

Published articles SHALL be consistent with one another and with the rules they publish. An article
SHALL NOT argue against a rule printed on the same page, characterise a widely held belief as false,
or contradict another article — a reader arrives to decide what to do, and a site arguing with
itself does not help them do it.

Where evidence and a rule sit at different points on the same question, the article SHALL present
the guidance a reader can act on rather than adjudicate between them. Adjusting a rule remains the
rulebook's business, not the article's.

Sources SHALL be identical across languages: a study does not change with the language it is read
about in, and two lists would drift.

Where an article describes the environment a candidate is applying into — how employers screen, or
what they are required to disclose — it SHALL reflect the current year's practice and law, and
SHALL cite a source from that year. Guidance about hiring goes stale on a schedule that guidance
about writing does not.

#### Scenario: Context is cited

- **WHEN** an article carries a passage of external evidence
- **THEN** at least one named source with a resolvable address is published with it

#### Scenario: An article with nothing to cite carries no context

- **WHEN** an article has no external evidence to offer
- **THEN** it publishes the rules and what the product does, and no unattributed claim

#### Scenario: Articles do not argue with themselves

- **WHEN** the published articles are read together
- **THEN** none disputes a rule printed alongside it, asserts that a common belief is false, or
  contradicts another article

#### Scenario: Claims about current hiring practice are current

- **WHEN** an article states how employers screen candidates now, or what they must disclose
- **THEN** it cites a source from the year it describes

#### Scenario: The same sources in every language

- **WHEN** an article's sources are compared across languages
- **THEN** they are the same sources

### Requirement: An article states only what the product does

Where an article describes the product's own behaviour, it SHALL describe behaviour the product
has. An article SHALL NOT recommend a practice the system does not apply, nor claim the product
performs a step it does not.

#### Scenario: The closing claim matches the product

- **WHEN** an article states what the product does about its dimension
- **THEN** that statement describes behaviour the system implements

### Requirement: The marketing site shares the app's blue in a soft palette

The marketing site SHALL use the app's primary blue for its brand colour and main actions, and SHALL
colour its feature bands with deep, low-chroma tones around that blue rather than saturated hues.
Text on every band SHALL keep at least 4.5:1 contrast.

#### Scenario: The main action

- **WHEN** a visitor sees "Build a resume with AI"
- **THEN** it is the same blue as the app's primary button

#### Scenario: A feature band

- **WHEN** a visitor scrolls past the feature bands
- **THEN** each is a muted deep tone with white text, not a saturated colour

### Requirement: The hero shows the product's result at a glance

The home hero SHALL state in three steps how the product is used, and its first screen SHALL show a
tailored resume drawn by a real template with an invented sample, beside the posting it was made
for, its match score and what changed. The sample SHALL be labelled as sample data.

#### Scenario: A first-time visitor

- **WHEN** a visitor lands on the home page
- **THEN** they see the three steps beside the main action, and a resume in the Contemporary
  template with its match score

#### Scenario: Another area

- **WHEN** the visitor chooses another tab
- **THEN** that area's screen replaces the resume, and the chosen tab fills with its colour

### Requirement: The gallery follows the catalog's new templates

Every template added to the pinned catalog that is built for screening systems SHALL appear in the
landing page's template gallery, in English and in Spanish, with its own invented candidate.

#### Scenario: A new template on the Spanish landing page

- **WHEN** a visitor opens the Spanish landing page after an upgrade that adds a template
- **THEN** the gallery shows that template's photograph with Spanish content

### Requirement: The story steps arrive from alternating sides

On the home page, each step of the product story SHALL slide and fade into place as it scrolls into view. The first step SHALL come from the left and each following step from the side opposite the one before it. A step's text and its product screen SHALL move together.

The movement SHALL ease to a stop, and a step SHALL be fully opaque and at rest before its centre reaches the centre of the window. The effect SHALL need no script and SHALL NOT change the steps' order, content or final layout.

#### Scenario: Steps alternate sides

- **WHEN** a visitor whose browser supports scroll-driven animation scrolls down through the story
- **THEN** the first and third steps come in from the left, and the second and fourth from the right

#### Scenario: Text and screen arrive together

- **WHEN** a step is part-way through its entrance
- **THEN** its text and its product screen are offset to the same side by the same distance

#### Scenario: A step is at rest when it is read

- **WHEN** a step's centre reaches the centre of the window
- **THEN** its text and screen are fully opaque and in their final position

#### Scenario: A link opens a step directly

- **WHEN** a visitor opens the page at a step's own address, such as `#tailoring`
- **THEN** that step's heading is fully visible and at rest

#### Scenario: Spanish page

- **WHEN** a visitor scrolls through the story on the Spanish home page
- **THEN** the steps arrive in the same way as on the English page

### Requirement: The story is complete without its motion

The story's steps SHALL be visible, in their final position and in order whenever the entrance does not run. The entrance SHALL NOT run for a visitor who prefers reduced motion.

#### Scenario: Reduced motion

- **WHEN** a visitor who prefers reduced motion opens the home page
- **THEN** every step is fully visible and in place, and none of them moves or fades on scroll

#### Scenario: No support for scroll-driven animation

- **WHEN** the page opens in a browser without scroll-driven animation
- **THEN** every step is fully visible and in place

#### Scenario: Scripting is off

- **WHEN** the page is opened with scripting disabled
- **THEN** every step can be read, and the entrance still runs where the browser supports it

### Requirement: The story's motion never widens the page

While any step is entering, the page SHALL NOT scroll sideways or become wider than the window, at any supported screen size.

#### Scenario: Phone

- **WHEN** a visitor scrolls through the story on a window 360 pixels wide
- **THEN** the page is never wider than the window, and nothing can be scrolled sideways

#### Scenario: Desktop

- **WHEN** a visitor scrolls through the story on a window 1440 pixels wide
- **THEN** no horizontal scrollbar appears

### Requirement: The privacy policy describes the Google Calendar data

The privacy policy SHALL state, in English and Spanish, what the app reads from and writes to a connected Google calendar, what it stores and for how long, that guests and descriptions are not stored, that the data is not used for advertising or to train models and is not sent to the model provider, and how to disconnect. It SHALL state that the use of Google user data follows the Google API Services User Data Policy, including its Limited Use requirements.

#### Scenario: Reading what happens to calendar data

- **WHEN** a visitor reads the privacy policy
- **THEN** they find what is read, written and kept from Google Calendar, the Limited Use statement, and how to withdraw access

### Requirement: The commercial site shows what Pro includes without a monthly limit

The pricing section, the FAQ and the terms of service SHALL state Pro's 300 matched resumes each month, what
happens when they are used, and which features are unlimited, in English and Spanish. The commercial site SHALL NOT
state the daily safety limits, and SHALL NOT claim that no limit of any kind exists. The terms SHALL say that accounts
used by scripts or shared between people may be slowed, paused or closed.

#### Scenario: A visitor reads Pro's card

- **WHEN** the pricing section is rendered in either language
- **THEN** Pro states 300 matched resumes each month and its unlimited features, with no note about daily limits

#### Scenario: No false promise

- **WHEN** any page of the commercial site is rendered
- **THEN** no text states a daily limit, and none says that there are no limits or caps at all

#### Scenario: Resumes are never called unlimited

- **WHEN** any page of the commercial site is rendered
- **THEN** no text describes matched resumes as unlimited
