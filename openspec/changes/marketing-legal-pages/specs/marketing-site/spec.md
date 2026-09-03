# marketing-site (delta)

## ADDED Requirements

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

The model provider SHALL be named explicitly, because résumé text and interview answers are
transmitted to it to produce the output, and that is the most material disclosure the product owes.

Where a stated constraint is enforced in code — such as the observability boundary carrying no
payloads and no free-text attributes, with the account identifier as the only identifier
transmitted — the policy SHALL describe that constraint as it is enforced.

#### Scenario: The model provider is disclosed

- **WHEN** the privacy policy is read
- **THEN** the provider that receives résumé text and interview answers in order to produce the
  rewrite is named, together with what it receives

#### Scenario: The observability boundary is described as enforced

- **WHEN** the policy describes error and performance reporting
- **THEN** it states that no résumé text, job posting text or interview answer is transmitted, and
  that the account identifier is the only identifier that leaves the runtime

### Requirement: The terms state the product's guarantee and its limits

The terms of service SHALL state the grounding guarantee the pipeline enforces — that a rewrite
draws only on the source résumé and the candidate's confirmed answers, and reports a requirement it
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
