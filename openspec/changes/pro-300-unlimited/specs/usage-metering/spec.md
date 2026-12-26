# usage-metering (delta)

## MODIFIED Requirements

### Requirement: Translations draw their own monthly allowance

A translation that calls the model SHALL reserve one unit of a `translation` allowance (Free 2
once, Starter 50 per month, Pro with no monthly limit), independent of the tailoring and career-record allowances and never
drawing credits. A failed translation SHALL be refunded. The usage view SHALL report the
translation allowance. A translation on a plan with no monthly limit SHALL still be counted.

The allowance SHALL be read from the plan catalog, so that an account's allowance follows a catalog
change from its next usage period without a migration.

#### Scenario: The allowance is spent

- **WHEN** the owner has used every translation their plan allows and chooses a language not saved
  for the current content
- **THEN** the response is 402 `quota_exceeded` with `allowance: translations`, and nothing is
  translated

#### Scenario: Pro has no monthly limit

- **WHEN** a Pro account makes its hundred-and-first translation this month
- **THEN** it is translated, and the use is counted

#### Scenario: A saved version needs no allowance

- **WHEN** the allowance is spent and the owner chooses a saved, current version
- **THEN** the switch succeeds

#### Scenario: A catalog change reaches the meter

- **WHEN** a plan's translation allowance changes in the catalog
- **THEN** the meter enforces the new allowance and the usage view reports it

## ADDED Requirements

### Requirement: Cover letters draw by plan, and a credit includes one

The system SHALL meter a generated cover letter as its own `cover_letter` operation, decided
atomically in this order:

1. On a plan with unlimited letters whose allowance is open, it SHALL succeed and be counted, and
   SHALL draw neither the resume allowance nor a credit.
2. The first letter written for a resume that a credit paid for SHALL succeed and draw nothing.
3. Otherwise it SHALL draw what a resume draws: the plan's allowance or grant, then a credit.

A letter that fails SHALL return exactly what it drew, including the letter a credit includes.

#### Scenario: Pro writes letters without using resumes

- **WHEN** a Pro account with 12 resumes left writes a cover letter
- **THEN** the letter is written and 12 resumes are still left

#### Scenario: Pro has used its resumes

- **WHEN** a Pro account has used its 300 resumes and holds no credits
- **THEN** another resume is refused and a cover letter is still written

#### Scenario: One credit buys a resume and its letter

- **WHEN** an account with one credit and no allowance makes a resume and then its cover letter
- **THEN** both are written, and one credit is used

#### Scenario: The included letter is given once

- **WHEN** two letters are requested at the same time for a resume that a credit paid for
- **THEN** one draws nothing and the other draws as any letter does

#### Scenario: A failed included letter

- **WHEN** the included letter fails to generate
- **THEN** the next letter for that resume still draws nothing

#### Scenario: Free letters share the grant

- **WHEN** a free account writes a letter for a resume made with its grant
- **THEN** one unit of the resume grant is used

#### Scenario: A cancelled plan's allowance has ended

- **WHEN** a cancelled Pro account whose allowance has ended writes a letter
- **THEN** the letter is no longer unlimited and draws a credit, or is refused without one

### Requirement: Work without a monthly limit is counted and reported as such

Career profile additions on Pro SHALL have no monthly limit. Work with no monthly limit SHALL still
be counted for the period, and the usage view SHALL report its limit as `null` with the used count and
no remaining figure.

#### Scenario: A Pro account reads its usage

- **WHEN** a Pro account calls `GET /usage`
- **THEN** its resume limit is 300, its translation and career profile limits are `null`, and no
  remaining figure is present for them

#### Scenario: Additions past the former limit

- **WHEN** a Pro account makes its hundred-and-fifty-first career profile addition this month
- **THEN** it is accepted, subject only to the safety limits
