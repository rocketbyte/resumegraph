# ai-step-config Specification

## Purpose

One place that says what every AI step in the product is told, which model it runs on and with what settings, so the owner can read it, change it and trust that nothing else decides.

## Requirements

### Requirement: Every AI step is configured in one file

One file in `libs/agents` SHALL hold, for every step that calls a model, its system prompt, message template, model, effort, reasoning setting, output-token limit and fallback model, together with the wording of the correction messages. No prompt text, model id or model setting SHALL be defined anywhere else, except the resume rules in the knowledge base and the field descriptions on the output schemas, which the file refers to.

#### Scenario: Changing a prompt

- **WHEN** the writer's system prompt is edited in the configuration file and the API is deployed
- **THEN** every rewrite uses the new text, with no other file changed

#### Scenario: Changing a model

- **WHEN** a step's model is changed in the configuration file
- **THEN** only that step runs on the new model, and no environment variable can override it

### Requirement: Steps read their configuration through one accessor

Every step SHALL obtain its configuration from one function that takes the step's name. The final system prompt SHALL be assembled once per process and SHALL be byte-identical for every call and every user. Tests and the benchmark SHALL be able to supply another configuration without editing the file.

#### Scenario: The prompt is stable between users

- **WHEN** the same step runs for two different candidates
- **THEN** both requests carry the same system prompt and the same output schema

### Requirement: A wrong configuration fails before it is deployed

The configuration SHALL be validated when it loads. A missing step, an empty prompt, a missing limit, or a combination the model does not accept SHALL be an error that the automated tests report.

#### Scenario: Reasoning switched off on a model that requires it

- **WHEN** a step names a model that cannot run without reasoning and sets reasoning to off
- **THEN** the tests fail and name the step

### Requirement: What each step sends can be printed

A command SHALL print, for each step, the full system prompt including the resume rules, the output schema and the settings. It SHALL make no paid call and SHALL contain no personal data.

#### Scenario: Reading everything in one place

- **WHEN** the command is run
- **THEN** all seven steps are shown as they are sent

### Requirement: No step requires provider retention

No step or fallback SHALL use a model that requires the provider to keep requests for a fixed period.

#### Scenario: A model that requires retention

- **WHEN** a step is configured with a model on the documented list of models that require retention
- **THEN** the tests fail and name the step
