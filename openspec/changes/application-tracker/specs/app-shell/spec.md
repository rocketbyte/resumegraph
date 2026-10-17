# app-shell — Delta

## ADDED Requirements

### Requirement: The sidebar groups the job search above the workspace

The sidebar SHALL present a **Job search** group between the primary Tailor action and the
Workspace group, as a labelled group for assistive technology. The group SHALL open with
**Applications**. Further job-search sections SHALL join this group only when they are built.

#### Scenario: Applications is in the Job search group

- **WHEN** a signed-in user views the sidebar
- **THEN** a Job search group sits above Workspace and contains Applications

#### Scenario: The group is announced as a group

- **WHEN** a screen reader reaches the Job search entries
- **THEN** they are announced as belonging to the Job search group

### Requirement: Applications is a routed section that owns its sub-paths

The shell SHALL route to the Applications section and to each application's page without a full
page reload, and the Applications entry SHALL be the one marked current for the section path and
every path beneath it.

#### Scenario: An application's page marks Applications current

- **WHEN** the user opens an application's page
- **THEN** Applications is the only sidebar entry marked current
