# runs-api — Delta

## ADDED Requirements

### Requirement: A run can be created for an application

`POST /runs` SHALL accept an application id. The server SHALL read that application owner-scoped,
SHALL use the job text in the request when one is sent and the application's posting otherwise,
and SHALL refuse the request when there is neither. The run SHALL be metered in the same
transaction that creates it, exactly as a run without an application is. After the run is stored,
the server SHALL link it to the application; a failure to link SHALL be reported and SHALL NOT fail
the run.

#### Scenario: The posting comes from the application

- **WHEN** a run is created with an application id and no job text
- **THEN** the run's job text is the application's posting, an allowance is drawn as for any run,
  and the application links the run

#### Scenario: Another account's application

- **WHEN** a run is created with an application id owned by another account
- **THEN** the request is refused as not found, no run is created and no allowance is drawn

#### Scenario: A failed link does not lose the run

- **WHEN** the run is stored but linking it to the application fails
- **THEN** the run proceeds, the failure is reported, and tracking the run later links it

### Requirement: Deleting a run unlinks it from applications

Deleting a run SHALL remove the run, and every cover letter deleted with it, from every
application that links them.

#### Scenario: Deleting a tracked run

- **WHEN** the owner deletes a run that an application links
- **THEN** the application no longer links the run or its letters
