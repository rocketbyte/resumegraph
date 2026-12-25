# billing-components Specification

## Purpose

TBD - created by archiving change checkout-page. Update Purpose after archive.

## Requirements

### Requirement: A library owns the presentation of a priced selection

The workspace SHALL contain a library, `libs/ui-billing`, holding the components that render a
priced catalog selection. Every surface that displays one SHALL render those components rather
than markup of its own.

The library SHALL depend only on the framework-free catalog and the design tokens. It SHALL NOT
import an application, a payment provider SDK, a router, or a data-fetching client.

#### Scenario: The library's dependencies are bounded

- **WHEN** the library's imports are inspected
- **THEN** they resolve only to the framework-free core and the design tokens

#### Scenario: A surface renders the component rather than its own markup

- **WHEN** a surface displays a priced selection
- **THEN** it renders the shared component and defines no plan or price markup of its own

### Requirement: The summary renders a plan or an on-demand purchase

`OrderSummary` SHALL render exactly one of two shapes from a selection: a subscription — the
plan name, the billing term, the per-month rate, and the amount billed on that term — or an
on-demand purchase — the quantity, the unit price, and the derived total.

Both figures SHALL be shown for a subscription. The amount actually billed SHALL NOT be omitted,
and SHALL NOT be rendered smaller or less prominently than the per-month rate.

#### Scenario: A subscription shows both figures

- **WHEN** the summary renders a plan on a term that bills less often than monthly
- **THEN** the per-month rate and the amount billed on that term are both present, at the same
  visual weight

#### Scenario: An on-demand purchase shows its arithmetic

- **WHEN** the summary renders a credit quantity
- **THEN** the quantity, the unit price, and the total are present

### Requirement: Every figure is derived from the catalog

The component SHALL compute every amount it displays from the catalog. It SHALL NOT accept a
price, total, or saving as literal text from its caller, and SHALL NOT hold a hard-coded amount.

#### Scenario: A caller cannot supply a price

- **WHEN** the component's inputs are inspected
- **THEN** they name a catalog selection and carry no price, total, saving, or currency string

#### Scenario: A catalog price change flows through

- **WHEN** a catalog amount changes
- **THEN** the rendered figures change with it and no displayed amount contradicts the catalog

### Requirement: Quantity editing is owned by the component

The component SHALL own the control that changes an on-demand quantity and SHALL own the
recomputation of the total that follows. A page composing the summary SHALL NOT implement
quantity arithmetic or a catalog price lookup of its own.

The component SHALL report the current quantity to its caller so the caller can start a checkout
for it, and SHALL report a quantity outside the catalog's range as not purchasable.

#### Scenario: The composing page holds no arithmetic

- **WHEN** the checkout page's source is inspected
- **THEN** it contains no quantity arithmetic and no catalog price lookup

#### Scenario: An out-of-range quantity is reported as unbuyable

- **WHEN** the quantity is set outside the catalog's permitted range
- **THEN** the component reports the selection as not purchasable rather than adjusting it

### Requirement: The action is a slot

The component SHALL render what a selection is and SHALL NOT decide what pressing a button does.
The caller SHALL supply the action, so a surface with no session renders the same summary as one
that can start a payment.

#### Scenario: The same summary serves both surfaces

- **WHEN** a surface that cannot start a checkout renders the summary
- **THEN** it renders the same component with a different action, and starts no checkout
