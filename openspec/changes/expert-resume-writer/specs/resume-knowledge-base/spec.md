## MODIFIED Requirements

### Requirement: GUIDE is derived from the knowledge base

`libs/core` SHALL expose a pure `buildGuide(knowledgeBase, dimensions?)` function that renders the
injected prompt digest from the structured rules — for every dimension, or for the given subset —
and the exported `GUIDE` constant SHALL be the result of applying it to the canonical knowledge
base for every dimension — never authored independently. Every rule's guidance MUST be
represented in the full digest so the prompt and the structured data cannot diverge.

#### Scenario: GUIDE is generated, not duplicated

- **WHEN** `GUIDE` is produced
- **THEN** it equals `buildGuide` applied to the canonical knowledge base, with no separately
  maintained copy of the rules

#### Scenario: Digest covers every rule

- **WHEN** `buildGuide` renders the digest for the canonical knowledge base
- **THEN** every rule `id` in the base is represented in the rendered digest

#### Scenario: A subset renders only its dimensions

- **WHEN** `buildGuide` is given a subset of dimensions
- **THEN** the digest holds every rule of those dimensions and no rule of any other

## ADDED Requirements

### Requirement: Writing-craft rules are encoded

The knowledge base SHALL encode rules for: ordering each role's bullets by relevance to the
posting; a bullet budget by recency; cutting bullets that do not support the target role; plain,
human language with jargon only where the posting or the field requires it; a summary structure
(professional identity for the target title, the strongest relevant proof, and what the candidate
brings, without first person or clichés); placing keywords where they are proven; using only
figures stated by the resume or the candidate; and writing in the target field's own measures of
success. Where a rule states a number or a phrase list that code also enforces, the statement
SHALL be rendered from the same constant.

#### Scenario: Budget rule and enforcement agree

- **WHEN** the bullet budget constant changes
- **THEN** the rule the writer reads states the new numbers with no second edit
