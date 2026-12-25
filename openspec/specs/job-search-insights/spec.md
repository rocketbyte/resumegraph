# job-search-insights Specification

## Purpose

TBD - created by archiving change job-search-insights. Update Purpose after archive.

## Requirements

### Requirement: Insights are derived from the tracker, never stored

The system SHALL derive a job search's measures on request from the owner's applications —
archived ones included — over a chosen period of the last 30 days, the last 90 days or all time,
counting an application by the date it was applied to. Applications never applied to SHALL NOT be
counted. The definitions SHALL live in one framework-free module, and no derived figure SHALL be
stored.

#### Scenario: An archived application still counts

- **WHEN** the owner archives an application applied to last week and opens the 30-day insights
- **THEN** it is counted

#### Scenario: Saved applications are not in the funnel

- **WHEN** the owner has ten saved applications and none applied to
- **THEN** the insights report no applications sent in the period

### Requirement: The funnel and the response are measured with their denominators

The insights SHALL report how many applications reached each pipeline stage and the rate from the
previous stage; the number rejected, withdrawn and closed without response; the share that received
a response — reaching Screening or being rejected after applying — with the median days to it; and
how many are still waiting. A withdrawal SHALL count as neither a response nor waiting.

#### Scenario: Measuring response

- **WHEN** of twenty applications, six reached Screening, four were rejected after applying and ten
  are still in Applied
- **THEN** the response is ten of twenty and ten are waiting

### Requirement: No rate is shown on fewer than five cases

Any rate whose denominator is below five SHALL be reported as a count of a count with no
percentage, in the response as well as on screen. The comparison of tailored and untailored
applications SHALL be reported only when each group has at least five applications, SHALL print
both counts, and SHALL state that the groups are self-selected rather than claim an effect.

#### Scenario: Two offers from three interviews

- **WHEN** two of three interviewing applications reached an offer
- **THEN** the offer step shows 2 of 3 and no percentage

#### Scenario: Too few untailored applications

- **WHEN** the owner has twelve tailored and three untailored applications in the period
- **THEN** the tailored comparison is not shown and the screen says how many more are needed

### Requirement: Activity is shown against an optional weekly goal

The insights SHALL report applications per week for the last twelve weeks in the owner's time zone
and locale's week. The owner SHALL be able to set a weekly application goal from one to one hundred,
kept with their profile, and the week's count SHALL be shown against it when set.

#### Scenario: Setting a goal

- **WHEN** the owner sets a goal of five and has applied three times this week
- **THEN** this week shows three of five

### Requirement: Response is broken down by source

The insights SHALL report the response for each application source, with applications that have no
source grouped as not recorded.

#### Scenario: Referrals

- **WHEN** four of five referred applications got a response
- **THEN** the referral row shows four of five and 80%

### Requirement: Salary is compared within one currency and period at a time

The insights SHALL show, for each currency and pay period in use, each application's posted range,
asked amount and offer base on one scale. Amounts in different currencies or periods SHALL NOT be
combined, converted, summed or averaged.

#### Scenario: Two currencies

- **WHEN** the owner has applications in USD per year and EUR per year
- **THEN** the insights show two separate salary plots

### Requirement: The Insights view is a view of Applications

The Applications section SHALL offer **Insights** beside Board and List, held in the address with
the period. Every chart SHALL have a table alternative with the same figures, and figures SHALL be
given as text and not only as lengths. Analytics SHALL record the view and the period and no
figure.

#### Scenario: Reading a chart as a table

- **WHEN** the owner switches the funnel to its table
- **THEN** the same stages and counts are shown as a table
