## MODIFIED Requirements

### Requirement: The catalog advertises only capabilities that ship

A plan's advertised inclusions SHALL name only capabilities the product actually has. An
entitlement MAY be granted before the feature that reads it exists — that is how a pricing
decision is recorded once — but it SHALL NOT be advertised until something honors it.

The `template_export` entitlement is now **honored**: a plan that grants it SHALL advertise it,
and the honesty test that previously forbade the words "template" and "export" in the copy of a
plan granting it SHALL no longer apply to that entitlement.

The inclusion line SHALL describe what the entitlement actually unlocks — exporting the designed
document — and SHALL NOT claim capabilities the change does not ship, such as a server-rendered
PDF, a LaTeX project, or a choice among several templates while the catalog holds one.

Plans that do not grant it SHALL keep their existing, accurate output line and SHALL NOT be
described as lacking the designer, which every plan has.

#### Scenario: A plan granting the entitlement advertises it

- **WHEN** the catalog is read
- **THEN** each plan that grants `template_export` names it in its inclusions

#### Scenario: No plan advertises an unimplemented entitlement

- **WHEN** the catalog is read
- **THEN** no plan advertises an entitlement that nothing yet honors

#### Scenario: The advertised line does not overclaim

- **WHEN** the inclusion copy for `template_export` is read
- **THEN** it does not promise a server-rendered PDF, a LaTeX export, or a number of templates
  the catalog does not contain

#### Scenario: The pricing page follows the catalog without being edited

- **WHEN** the marketing pricing section is generated
- **THEN** it shows the new inclusion, because it is generated from the catalog at build time

### Requirement: An entitlement is enforced where it can be enforced

A capability sold as an entitlement SHALL be checked before it is delivered. `template_export`
SHALL gate the **export** of a designed document — and SHALL NOT gate choosing a template or
editing one, which are not exports.

Where the capability is delivered entirely in the browser, the check SHALL be presented honestly
as a product boundary: an account without the entitlement SHALL be told what unlocks it and routed
to the plan it is sold on, rather than being shown a control that silently does nothing.

#### Scenario: An entitled account can export

- **WHEN** an account on a plan granting `template_export` exports a designed resume
- **THEN** the export proceeds

#### Scenario: An unentitled account is routed to the plan, not blocked silently

- **WHEN** an account without the entitlement attempts to export
- **THEN** it is told which plan includes it and offered the way to get it

#### Scenario: Editing is not gated

- **WHEN** an account without the entitlement opens the designer
- **THEN** it can choose a template, edit the document, and save
