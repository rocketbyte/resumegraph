# firebase-project (delta)

## ADDED Requirements

### Requirement: The application origin is excluded from search indexes

The application's hosting target SHALL send a response header excluding every path from search
indexes. The application rewrites all paths to a single client-rendered shell, so every URL returns
a success response carrying the same empty document; without this, the origin offers an unbounded
supply of identical thin pages under the product's brand.

The exclusion SHALL be a response header rather than a rule in `robots.txt`, and crawling SHALL
remain permitted, because a crawler must be able to fetch a URL in order to observe the header.
Disallowing the paths instead would conceal it while permitting the URLs to be indexed without
their content.

#### Scenario: Every path on the application origin is excluded

- **WHEN** any path on the application origin is requested
- **THEN** the response carries a header excluding it from indexing

#### Scenario: Crawling remains permitted so the header is observed

- **WHEN** the application origin's crawl directives are read
- **THEN** they permit fetching, so the exclusion header can be seen
