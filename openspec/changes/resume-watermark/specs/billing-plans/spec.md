## MODIFIED Requirements

### Requirement: An entitlement is enforced where it can be enforced

A capability sold as an entitlement SHALL be checked before it is delivered. `template_export`
SHALL gate the **clean** export of a designed document: without it an account SHALL receive its
PDF with the brand watermark and SHALL NOT receive the plain-text export. It SHALL NOT gate
choosing a template or editing one.

An account without the entitlement SHALL be told what unlocks it and routed to the plan it is sold
on, rather than shown a control that silently does nothing.

#### Scenario: An entitled account can export

- **WHEN** an account on a plan granting `template_export` exports a designed resume
- **THEN** the export proceeds, without the brand watermark

#### Scenario: An unentitled account is routed to the plan, not blocked silently

- **WHEN** an account without the entitlement opens the export control
- **THEN** it is offered the PDF with the brand watermark, told which plan removes the mark, and
  offered the way to get it

#### Scenario: Editing is not gated

- **WHEN** an account without the entitlement opens the designer
- **THEN** it can choose a template, edit the document, and save
