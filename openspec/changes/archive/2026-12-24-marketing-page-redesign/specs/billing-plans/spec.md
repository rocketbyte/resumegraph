# billing-plans (delta)

## ADDED Requirements

### Requirement: The catalog names the tailoring operation in the product's word for it

The plan catalog's advertised inclusions SHALL describe the metered operation using the same
noun the product's commercial and in-product surfaces use for it. The catalog is rendered
verbatim by both the public pricing page and the in-app plan picker, so a word chosen here is
the word a buyer reads in both places — and a catalog that names the operation differently from
the page selling it presents two products.

The guards that hold the catalog honest SHALL NOT be keyed to that noun where they can be keyed
to something stabler. Where a guard must name it — the check that no plan advertises an
unlimited allowance for a capped operation — the noun SHALL be updated with the copy, so the
guard cannot silently stop matching the lines it exists to police.

#### Scenario: The advertised operation and the page agree on its name

- **WHEN** a plan's inclusions and the public pricing page are read together
- **THEN** both name the metered operation with the same noun

#### Scenario: The allowance guard still finds the line after a wording change

- **WHEN** an inclusion's wording changes but its leading figure does not
- **THEN** the guard that matches the advertised allowance against the enforced cap still finds
  and checks that line

#### Scenario: The unlimited-claim guard tracks the noun

- **WHEN** the noun naming the metered operation changes in the catalog
- **THEN** the guard forbidding an unlimited claim about a capped operation names the new noun,
  and a line claiming an unlimited allowance for it still fails
