## ADDED Requirements

### Requirement: Tracer port abstracts step-level observability

`libs/core` SHALL define a `Tracer` interface through which domain and pipeline code reports the
boundaries of a unit of work — a name, a set of attributes, and the asynchronous operation itself —
without depending on any observability SDK. The interface SHALL be framework-free, and `libs/core`
SHALL remain dependency-free apart from its existing schema library.

A **no-op implementation SHALL be provided as the default**, so code that reports through the port
runs identically when no tracing implementation is supplied. Reporting a unit of work SHALL NOT
change the result of that work: the port SHALL return what the wrapped operation returned and SHALL
propagate what it raised, unchanged.

Attribute values SHALL be restricted to simple scalars, and implementations SHALL bound the size of
recorded values, so that free text cannot be transmitted through this interface.

#### Scenario: Pipeline code reports steps without an SDK

- **WHEN** the pipeline source is inspected
- **THEN** it reports step boundaries through the `Tracer` interface from `@cvgs/core` and imports
  no observability SDK

#### Scenario: The default is inert

- **WHEN** code that reports through the port runs with no tracer supplied
- **THEN** the default no-op is used, nothing is recorded, and the behavior is unchanged

#### Scenario: Reporting is transparent to results

- **WHEN** an operation wrapped by the port returns a value or raises an error
- **THEN** the same value is returned or the same error is raised to the caller

#### Scenario: Free text cannot pass through the port

- **WHEN** an attribute is supplied whose value exceeds the implementation's bound
- **THEN** it is truncated or rejected before being recorded
