## ADDED Requirements

### Requirement: The grounding text is the career record together with its evidence

When a run is grounded on the career record, the text supplied to the pipeline SHALL be the record's
résumé **together with its evidence log** — the answers the candidate has confirmed, verbatim, each
with the question it answered.

The evidence SHALL be presented as evidence, distinctly labelled, and SHALL NOT be presented as
résumé prose — so that the grounding rule applies to it exactly as it applies to a source document.

Building that text SHALL be a **pure function** of the record: no model call, no I/O, and the same
record always producing the same text.

The pipeline's grounding rule SHALL be unchanged: it may use only what its source states and what
the candidate confirmed, and anything it cannot honestly ground SHALL still be reported as missing
rather than written in.

#### Scenario: Confirmed answers reach the writer

- **WHEN** a run is grounded on a record holding confirmed answers
- **THEN** those answers are part of the grounding text, verbatim

#### Scenario: Evidence is labelled as evidence

- **WHEN** the grounding text is inspected
- **THEN** the evidence is distinguishable from the résumé's own content

#### Scenario: The same record produces the same text

- **WHEN** the grounding text is built twice from an unchanged record
- **THEN** the two are identical, and no model was called

#### Scenario: Nothing is invented from a fuller source

- **WHEN** the record does not support a requirement
- **THEN** it is reported as missing, exactly as before

### Requirement: The cost of grounding on the record is measured, not assumed

The token cost of a run grounded on a **populated** career record SHALL be measured before this
change is considered complete, and recorded alongside the priced expectation.

Where the measured cost materially exceeds the expectation, the record SHALL be projected to a
bounded grounding text designed from that measurement — not from an estimate made in advance.

#### Scenario: The measurement exists

- **WHEN** the change is reviewed for completion
- **THEN** a measured per-node token count for a run grounded on a populated record is recorded

#### Scenario: A bad number changes the design

- **WHEN** the measured cost materially exceeds the priced expectation
- **THEN** a bounded projection of the record is designed from the measurement
