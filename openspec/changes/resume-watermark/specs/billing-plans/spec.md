## MODIFIED Requirements

### Requirement: An entitlement is enforced where it can be enforced

A capability sold as an entitlement SHALL be checked before it is delivered. `template_export`
SHALL gate only the **clean** PDF: without it a resume's PDF carries the brand watermark unless
the resume was paid for (`pdf-export`). It SHALL NOT gate plain text, choosing a template, or
editing.

An account without it SHALL be routed to the plan it is sold on, never shown a control that
silently does nothing.

#### Scenario: An entitled account can export

- **WHEN** an account on a plan granting `template_export` exports a designed resume
- **THEN** the export proceeds, without the brand watermark

#### Scenario: An unentitled account is routed to the plan, not blocked silently

- **WHEN** an account without the entitlement opens the export control of a resume whose file is
  marked
- **THEN** it is offered the PDF with the brand watermark and the plain text, told which plan
  removes the mark, and offered the way to get it

#### Scenario: Editing is not gated

- **WHEN** an account without the entitlement opens the designer
- **THEN** it can choose a template, edit the document, and save
