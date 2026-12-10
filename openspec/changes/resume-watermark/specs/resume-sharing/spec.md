## ADDED Requirements

### Requirement: A shared link carries the brand watermark its file would

The public page of a shared resume SHALL draw the brand watermark when the resume's PDF would
carry it — by its owner's plan, decided when the page is served rather than when the link was
made, and by what paid for the resume. If the owner's plan cannot be read, the page SHALL draw the
mark.

#### Scenario: A free owner's link

- **WHEN** a visitor opens a link to a resume its free owner tailored with the free plan's grant
- **THEN** the resume shows the brand watermark, on screen and when printed

#### Scenario: The owner upgrades

- **WHEN** the owner of a link upgrades to a plan granting `template_export`
- **THEN** the link shows no brand watermark from then on, without being shared again
