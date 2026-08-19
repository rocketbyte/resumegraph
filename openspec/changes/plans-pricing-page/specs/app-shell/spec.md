## REMOVED Requirements

### Requirement: Plan selection is a single shared surface

**Reason:** Ownership of plan selection moves to the `plan-selection` capability, which presents it
as a routed page rather than a modal.

The rule this requirement existed to enforce — one surface, one catalog, no second differently
shaped list — is **kept in full** and re-stated by `plan-selection`, along with the catalog-driven
order, the featured emphasis, and the current plan being marked and not purchasable. Only the
modal presentation is dropped: a surface where money is decided needs an address that can be
linked, shared, and crawled, and a dialog cannot have one.

### Requirement: A plan named in the address is selected and pursued

**Reason:** The _pursuing_ is deliberately deleted; the _selecting_ moves to `plan-selection`.

A URL that redirects a signed-in user to a payment provider without any action of theirs is not a
capability worth keeping. The flow it was written for — a visitor who chose on the marketing page,
signed in, and should not be asked twice — is better served by a page that opens with their choice
visibly selected and one press from done. `plan-selection` requires exactly that, and requires that
an address can never on its own cause a charge.

## MODIFIED Requirements

### Requirement: Section routing

The shell SHALL route the primary sections — Documents, Tailor to Job, Cover letters, Global
resume, and Settings — and SHALL redirect an unknown path to the landing section.

The shell SHALL additionally route the **plan selection page** at its own address, rendering it as
a routed screen like any other section rather than as an overlay on the section beneath it. The
shell SHALL NOT hold the catalog, an emphasis rule, or any purchase behavior of its own; it routes
to the page and owns nothing about what the page presents.

The plan selection address SHALL be reachable while signed in, SHALL survive authentication when a
signed-out visitor arrives at it, and SHALL be a normal history entry so that leaving it goes back
to where the user came from.

#### Scenario: Sections are routed

- **WHEN** a user navigates to a primary section
- **THEN** the shell renders that section

#### Scenario: An unknown path redirects to the landing section

- **WHEN** a user navigates to a path the shell does not know
- **THEN** they are redirected to the landing section

#### Scenario: Plan selection is a routed screen

- **WHEN** the plan selection address is opened
- **THEN** the shell renders the plan selection page as a routed screen, not as an overlay

#### Scenario: The shell owns nothing about the catalog

- **WHEN** the shell renders
- **THEN** it presents no plan, price, or purchase control of its own

#### Scenario: The address survives sign-in

- **WHEN** a signed-out visitor arrives at the plan selection address and authenticates
- **THEN** they arrive at the plan selection page rather than the landing section

#### Scenario: Leaving goes back

- **WHEN** a user opens plan selection from a section and then leaves it
- **THEN** they return to the section they came from
