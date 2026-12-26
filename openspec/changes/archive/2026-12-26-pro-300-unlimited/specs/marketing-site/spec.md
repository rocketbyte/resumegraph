# marketing-site (delta)

## ADDED Requirements

### Requirement: The commercial site shows what Pro includes without a monthly limit

The pricing section, the FAQ and the terms of service SHALL state Pro's 300 matched resumes each month, what
happens when they are used, and which features are unlimited, in English and Spanish. The commercial site SHALL NOT
state the daily safety limits, and SHALL NOT claim that no limit of any kind exists. The terms SHALL say that accounts
used by scripts or shared between people may be slowed, paused or closed.

#### Scenario: A visitor reads Pro's card

- **WHEN** the pricing section is rendered in either language
- **THEN** Pro states 300 matched resumes each month and its unlimited features, with no note about daily limits

#### Scenario: No false promise

- **WHEN** any page of the commercial site is rendered
- **THEN** no text states a daily limit, and none says that there are no limits or caps at all

#### Scenario: Resumes are never called unlimited

- **WHEN** any page of the commercial site is rendered
- **THEN** no text describes matched resumes as unlimited
