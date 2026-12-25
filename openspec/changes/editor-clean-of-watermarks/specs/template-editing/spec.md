## ADDED Requirements

### Requirement: The editor's page is free of watermarks

The editor SHALL NOT draw a watermark over the page on screen, neither the brand watermark nor the candidate's own. The preview, a shared link, the exported PDF and a print made from the editor SHALL carry every watermark the resume has. Where the candidate sets their own watermark, the editor SHALL say where it appears.

#### Scenario: A free resume in the editor

- **WHEN** an owner opens a resume whose PDF carries the brand watermark in the editor
- **THEN** no watermark is drawn over the page, and the preview and the downloaded PDF still show it

#### Scenario: The candidate's own watermark

- **WHEN** the candidate turns on a "Draft" watermark in the editor
- **THEN** the page stays clean, the controls say the watermark appears in the preview and the download, and it does

#### Scenario: Printing from the editor

- **WHEN** the owner of that free resume prints from the editor, or the PDF download falls back to printing
- **THEN** every printed page carries the brand watermark
