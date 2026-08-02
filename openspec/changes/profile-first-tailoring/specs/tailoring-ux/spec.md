## ADDED Requirements

### Requirement: Tailoring begins at the job when a career record exists

When the candidate has a career record with content, the tailoring flow SHALL open on the **target
job** step and SHALL NOT ask for a résumé.

The flow's steps SHALL reflect that: a candidate with a record SHALL see the steps that apply to
them, and SHALL NOT be shown a résumé step marked as already satisfied.

When the candidate has **no** career record, the flow SHALL say so and SHALL offer both ways to make
one — adding a résumé they have, or starting one from scratch — and SHALL continue to the job step
once a record exists.

When the candidate's record exists but holds no content, the flow SHALL refuse to start a run, SHALL
say that the record is empty, and SHALL link to it.

#### Scenario: A candidate with a record starts at the job

- **WHEN** a candidate with a populated career record opens the tailoring flow
- **THEN** the first step is the target job, and no résumé is requested

#### Scenario: A candidate with no record is offered both ways to make one

- **WHEN** a candidate with no career record opens the tailoring flow
- **THEN** the flow explains that a record is needed and offers both adding a résumé and starting
  from scratch

#### Scenario: An empty record does not silently produce a résumé

- **WHEN** a candidate whose record holds no content tries to start a run
- **THEN** the flow refuses, says the record is empty, and links to it

#### Scenario: No pre-satisfied step is displayed

- **WHEN** a candidate with a record views the flow's steps
- **THEN** no résumé step is shown as completed

### Requirement: What grounds the run is stated, and can be overridden by choice

The job step SHALL state that the candidate's career record is what will be tailored, SHALL show
when that record was last updated, and SHALL link to it.

The flow SHALL offer, **off by default**, the option to ground this run on a different résumé
instead. Choosing it SHALL reveal an uploader, and SHALL ground **only that run** on the supplied
document.

Using a one-off résumé SHALL NOT modify the career record.

#### Scenario: The default is visible

- **WHEN** the candidate reaches the job step
- **THEN** the screen states that their career record will be tailored and shows when it was last
  updated

#### Scenario: The override is available but not the default

- **WHEN** the job step is first shown
- **THEN** the option to use a different résumé is present and not selected

#### Scenario: A one-off source grounds only its own run

- **WHEN** a candidate grounds a run on a one-off upload
- **THEN** that run uses the uploaded document and the career record is unchanged

### Requirement: A one-off résumé can be kept, by the candidate's choice

After a run grounded on a one-off upload, the flow SHALL offer to add that document to the career
record.

The offer SHALL route into the normal way sources are added — with the same review and the same
allowance — and SHALL NOT add it automatically.

Declining SHALL cost nothing and SHALL leave the record unchanged.

#### Scenario: The offer appears after a one-off run

- **WHEN** a run grounded on a one-off upload finishes
- **THEN** the candidate is offered the option to add that document to their career record

#### Scenario: Keeping goes through the normal path

- **WHEN** the candidate accepts the offer
- **THEN** the document is added through the same review and allowance as any other source

#### Scenario: Declining is free

- **WHEN** the candidate declines
- **THEN** no allowance is consumed and the record is unchanged

## REMOVED Requirements

### Requirement: The candidate selects a résumé to tailor from

**Reason**: The step existed because the system had no accumulated knowledge of the candidate, so
every run had to be told which document to start from. `tailor-from-existing-resume` (#20) improved
it by offering the three most recent finished runs, and named the underlying truth in its own
proposal: the résumés worth reusing are the ones the candidate created here. The career record makes
that permanent and complete, so the selection is a decision with one right answer — which is a
decision the product should stop asking for. Both controls go: the three-most-recent radio group and
the dropzone beside it.

**Migration**: A candidate with a career record starts at the target job; nothing is asked and
nothing is lost. A candidate with no record is offered the two ways to build one, and the résumés
they already produced here can be folded in with no model call. The capability the picker provided —
tailoring from a document that is not the current record — survives as the opt-in one-off source on
the job step, which additionally offers to keep the document afterwards. No stored data is affected;
the picker read `GET /runs`, which is unchanged and still serves the documents list.
