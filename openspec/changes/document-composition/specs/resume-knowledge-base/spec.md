## ADDED Requirements

### Requirement: The addable-section catalog is derived from the standard-headings rule

The catalog of sections a candidate may add SHALL be **derived from the knowledge base**, not
declared independently of it. Each entry's recommended heading SHALL be one the knowledge base's
standard-headings rule names as recognised by applicant-tracking software.

The product SHALL NOT recommend a heading the knowledge base does not, and SHALL NOT advise against
a heading the knowledge base recommends. When the rule changes, the catalog SHALL change with it.

Where the product permits a heading the knowledge base does not recommend, it SHALL state the
knowledge base's own reason — that segmentation depends on recognised headings — rather than an
unexplained warning.

#### Scenario: Every recommended heading is knowledge-base backed

- **WHEN** the addable-section catalog is inspected
- **THEN** every recommended heading is one the standard-headings rule names

#### Scenario: The catalog cannot drift from the rule

- **WHEN** the standard-headings rule changes
- **THEN** the catalog reflects the change without being edited separately

#### Scenario: A warning carries the rule's reasoning

- **WHEN** a candidate is warned about a non-standard heading
- **THEN** the warning states why recognised headings matter, drawn from the rule itself
