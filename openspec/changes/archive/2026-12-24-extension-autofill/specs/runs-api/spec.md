## ADDED Requirements

### Requirement: A resume can be written in the background from the career record

The API SHALL accept `POST /runs/unattended` with an application id and SHALL tailor a resume to
that application's saved posting from the owner's career record, analyzing and writing it in the
one request with no interview. It SHALL reserve one tailoring exactly as `POST /runs` does,
refund it if the analysis fails, apply the rewrite limit to the writer, link the run to the
application, and mark the run `unattended` with the job's label ("Role · Company"). It SHALL spend
nothing when the owner has no career record (`no_resume_source`), and SHALL answer with the run
already being written when a background run for that application is still in flight.

#### Scenario: Written from the career record

- **WHEN** an owner with a career record asks for a background resume for a saved job
- **THEN** the run is analyzed and written, stored as done, linked to the job, and listed as
  `unattended` with the job's label

#### Scenario: No career record

- **WHEN** the owner has no career record
- **THEN** the API answers `no_resume_source`, creates no run and calls no model

#### Scenario: A second request while the first is writing

- **WHEN** a background resume for the same job is still being written
- **THEN** the API answers with that run and reserves nothing

### Requirement: A listing says which resumes were written in the background

A run summary SHALL carry `unattended` and `job_label` for a run written in the background, so a
client can announce it before its posting is analyzed. `job_label` names the job, not the
candidate, and is bounded to 200 characters and deleted with the run.

#### Scenario: Listing a background resume in progress

- **WHEN** a background resume is still being analyzed
- **THEN** its summary carries `unattended` and the job's label, and its title is that label
