## MODIFIED Requirements

### Requirement: Export is owner-scoped, entitled, and unmetered

Exporting a resume SHALL be available only to the account that owns it; a request from any other
account SHALL be refused.

Every owner SHALL be able to export a PDF. The PDF of a resume nobody paid for SHALL carry the
brand watermark over every page. A resume is paid for when its owner's plan grants
`template_export`, or when it was tailored on a paid plan's allowance or on a purchased credit;
then its PDF SHALL carry none. A cover letter written for a resume SHALL follow that resume.
Choosing a template and editing SHALL remain ungated.

Export SHALL NOT consume a run allowance or a credit, and SHALL NOT make a model call.

#### Scenario: A non-owner cannot export

- **WHEN** an account requests an export of a resume it does not own
- **THEN** the request is refused

#### Scenario: An unentitled owner exports a watermarked file

- **WHEN** an owner without the export entitlement exports a resume tailored with the free plan's
  grant, a resume started blank, or a cover letter for either
- **THEN** the PDF is returned with the brand watermark over every page

#### Scenario: An entitled owner exports a clean file

- **WHEN** an owner whose plan grants `template_export` exports a resume
- **THEN** the PDF carries no brand watermark

#### Scenario: A resume paid for with a credit exports clean

- **WHEN** an owner without the export entitlement exports a resume tailored on a purchased credit
- **THEN** the PDF carries no brand watermark

#### Scenario: Exporting costs no allowance

- **WHEN** an owner exports a resume
- **THEN** no run allowance or credit is consumed and no model call is made

## ADDED Requirements

### Requirement: The server alone decides the brand watermark

The brand watermark SHALL be decided by the server for every render, from the owner's plan at the
time of the request and what the server recorded as paying for the resume when it was tailored. Its
text, position, colour and opacity SHALL be fixed by the server. Nothing a client sends — the
presentation, a header, or the request body — SHALL add, change, fade or remove it. A failure to
read the plan SHALL fail the export rather than produce a clean file.

#### Scenario: A client cannot remove the brand watermark

- **WHEN** an unentitled owner saves a presentation that names a watermark of its own, or none
- **THEN** the exported PDF still carries the brand watermark, as the server defines it

#### Scenario: An unreadable plan never yields a clean file

- **WHEN** the owner's plan cannot be read during an export
- **THEN** the export fails and no file is returned

### Requirement: A watermark is never text in the file

A watermark SHALL be drawn as a picture of its text. The PDF's extractable text SHALL be identical
with and without watermarks, so that an applicant tracking system reads only the resume.

#### Scenario: Extracted text is unchanged by a watermark

- **WHEN** the same resume is exported with and without watermarks
- **THEN** the text extracted from both files is identical

### Requirement: Watermarks are part of what a render depends on

The watermarks drawn on a file SHALL be among the inputs that identify a rendered artifact, so a
file rendered with one set of marks is never served for a request that would draw another.

#### Scenario: An upgrade is not served a cached watermarked file

- **WHEN** an owner exports, upgrades to a plan granting `template_export`, and exports the
  unchanged resume again
- **THEN** a clean file is rendered and returned, not the cached watermarked one

#### Scenario: A lapsed plan is not served a cached clean file

- **WHEN** an owner exports a resume tailored with the free plan's grant on a paid plan, the plan
  lapses, and the owner exports again
- **THEN** a watermarked file is rendered and returned
