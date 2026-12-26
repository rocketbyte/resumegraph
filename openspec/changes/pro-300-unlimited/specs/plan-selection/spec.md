# plan-selection (delta)

## ADDED Requirements

### Requirement: The app says what still works when the resumes run out

When a Pro account has used its monthly resumes, the app SHALL say when they return, that cover
letters, translations, career profile additions and assessments keep working, and how to
get more. A request refused by a safety limit SHALL say when to try again and SHALL NOT offer a purchase.

#### Scenario: The three hundredth resume is used

- **WHEN** a Pro account with no resumes left starts another
- **THEN** the app gives the return date and how to get more, and writing a cover letter stays open

#### Scenario: A safety limit is reached

- **WHEN** a request is refused with `429`
- **THEN** the app says when to try again and shows no upgrade or purchase

### Requirement: The plans page and checkout show Pro's one limit and what is unlimited

Wherever the app shows Pro for sale, it SHALL state 300 matched resumes each month, each unlimited feature, and the daily
safety limits beside them, from the catalog. The price and the billing terms SHALL be the catalog's, unchanged by this
requirement.

#### Scenario: A buyer compares the plans

- **WHEN** the plans page renders in either language
- **THEN** Pro's card states 300 resumes each month, its unlimited features and the safety limits

#### Scenario: A buyer reaches checkout

- **WHEN** checkout opens for Pro on any term
- **THEN** the order's list states the same 300 and the same unlimited features
