# marketing-site (delta)

## ADDED Requirements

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
