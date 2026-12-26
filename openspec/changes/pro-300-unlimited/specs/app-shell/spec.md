# app-shell (delta)

## MODIFIED Requirements

### Requirement: The sidebar shows the plan as a compact usage line

The sidebar SHALL present the plan as one line of the account card: a usage indicator, the plan
name, the remaining allowance, and an upgrade action that is visible without opening anything.
Activating the line SHALL show the plan's details — the usage meter, any bought resumes, and when
the allowance returns, as a date — with a link to the plans, and SHALL list what the plan includes without
a monthly limit. The indicator SHALL warn when a tenth of the allowance or less is left, and never
later than at one. When the monthly allowance is spent and bought
resumes remain, the line SHALL report the bought balance rather than an empty allowance. When the
sidebar is collapsed, the usage indicator SHALL remain and SHALL open the same details.

#### Scenario: Upgrade is one click away

- **WHEN** the sidebar is expanded
- **THEN** an upgrade action leading to the plans is visible in the plan line

#### Scenario: A bought balance is reported in the line

- **WHEN** the allowance is spent and the account holds bought resumes
- **THEN** the plan line reports the bought balance

#### Scenario: A collapsed rail still reports usage

- **WHEN** the sidebar is collapsed
- **THEN** the usage indicator is shown and opens the plan's details

#### Scenario: What is left of 300

- **WHEN** a Pro account with 212 resumes left opens the plan line
- **THEN** it reads 212 of 300 left, the date they return, and the unlimited features

#### Scenario: Running low

- **WHEN** a Pro account has 30 resumes left
- **THEN** the usage indicator warns, and nothing is blocked
