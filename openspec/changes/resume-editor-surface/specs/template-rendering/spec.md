## ADDED Requirements

### Requirement: Which templates are offered is operator-configurable

The catalog SHALL remain the definitive set of templates that **exist**, and SHALL keep the
renderer-bound facts — identifier, page size, and ATS guarantees — in the framework-free layer,
so that what a template claims stays verifiable against what its renderer does.

Separately, the system SHALL support per-template **operator configuration**: whether a template is
offered, the order it is offered in, whether it is emphasised, and an optional short badge. This
configuration SHALL be data an operator can change without a deployment.

Resolving the offered templates SHALL be a **pure function** over the catalog and the
configuration. Configuration naming a template the catalog does not contain SHALL be ignored, so
configuration can never introduce a template that has no renderer.

Resolution SHALL yield **at least one** template. If configuration would leave none offered, or no
configuration is available at all, the catalog's default SHALL be offered — an editor with nothing
to choose is a broken screen, and a misconfiguration must not produce one.

Absent configuration SHALL behave exactly as the catalog alone: every template offered, in catalog
order, none emphasised.

#### Scenario: Configuration decides what is offered and in what order

- **WHEN** configuration disables one template and orders the rest
- **THEN** the disabled one is not offered and the others appear in the configured order

#### Scenario: No configuration is the catalog

- **WHEN** no configuration exists
- **THEN** every catalog template is offered, in catalog order

#### Scenario: Configuration cannot invent a template

- **WHEN** configuration names an identifier the catalog does not contain
- **THEN** it is ignored and no such template is offered

#### Scenario: Something is always offered

- **WHEN** configuration would leave no template enabled
- **THEN** the catalog's default template is offered anyway

#### Scenario: Unreachable configuration degrades to the catalog

- **WHEN** the configuration store cannot be read
- **THEN** the offered templates are the catalog's, and the editor still opens

#### Scenario: The guarantees stay in code

- **WHEN** a template's ATS guarantees or page size are read
- **THEN** they come from the catalog and cannot be overridden by configuration

### Requirement: The offered templates are served to the client

The API SHALL expose the resolved templates so the editor renders the same list the operator
configured.

The response SHALL carry no personal data and SHALL be identical for every caller, since it
describes the product rather than any account.

#### Scenario: The editor is served the resolved list

- **WHEN** the templates are requested
- **THEN** the response carries each offered template's identifier, name, description, page size,
  ATS guarantees, and its emphasis and badge when configured

#### Scenario: The response is not owner-scoped

- **WHEN** two different accounts request the templates
- **THEN** both receive the same list, and it contains no resume text, identifier, or account data

### Requirement: Disabling a template does not restyle documents already using it

A stored presentation naming a template that configuration no longer offers SHALL continue to
render in that template.

Disabling SHALL affect only what is offered for selection.

#### Scenario: A saved resume keeps its template

- **WHEN** an owner opens a resume whose stored template has since been disabled
- **THEN** it renders in that template, unchanged

#### Scenario: A disabled template is not offered for new selection

- **WHEN** the chooser is shown
- **THEN** the disabled template is absent from it
