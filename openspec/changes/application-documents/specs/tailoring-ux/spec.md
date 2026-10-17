# tailoring-ux — Delta

## ADDED Requirements

### Requirement: The intake can start from an application

When the Tailor flow is opened for an application, the intake SHALL show the application's posting
in the job field, captioned with the application's company, and SHALL let the candidate edit it. It
SHALL send the application's id and SHALL send the job text only when the candidate edited it.

#### Scenario: Unedited posting is not sent back

- **WHEN** the candidate starts tailoring for an application without editing the job field
- **THEN** the request names the application and carries no job text

### Requirement: The Review step offers to track the application

The Review step of a tailored run with a posting SHALL offer **Track this application**, or **Open
application** when the run is already linked to one.

#### Scenario: Tracking after tailoring

- **WHEN** the candidate finishes a tailored run that no application links and chooses Track this
  application
- **THEN** an application is created from the run and opened
