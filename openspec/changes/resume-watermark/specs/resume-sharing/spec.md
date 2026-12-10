## ADDED Requirements

### Requirement: A shared link carries the brand watermark of its owner's plan

The public page of a shared resume SHALL draw the brand watermark when its owner's plan does not
grant `template_export`, decided when the page is served rather than when the link was made. If
the owner's plan cannot be read, the page SHALL draw the mark.

#### Scenario: A free owner's link

- **WHEN** a visitor opens a link shared by an account without the export entitlement
- **THEN** the resume shows the brand watermark, on screen and when printed

#### Scenario: The owner upgrades

- **WHEN** the owner of a link upgrades to a plan granting `template_export`
- **THEN** the link shows no brand watermark from then on, without being shared again
