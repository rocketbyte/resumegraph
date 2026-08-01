## ADDED Requirements

### Requirement: Everything the editor can adjust is stored

Every adjustment the editor offers SHALL be expressible in the **stored presentation**: the
template, the text of any editable field, the number of bullets in an entry, the document style,
and the per-field formatting.

The editor SHALL NOT offer an adjustment that the stored presentation cannot express. An adjustment
that only the editing session knows about is one the server cannot reproduce, and a document that
renders differently on the server than on screen is the failure this rule exists to prevent.

Saving SHALL therefore be sufficient: after a save, the stored document SHALL reproduce, on its
own, everything the candidate has changed.

#### Scenario: Every control's effect survives a save and a reload

- **WHEN** a candidate changes text, adds and removes a bullet, changes the typeface, the size
  scale and the ink, formats individual lines, switches template, saves, and reloads
- **THEN** the reloaded document shows every one of those changes

#### Scenario: No control writes outside the stored presentation

- **WHEN** the editor's controls are inspected against the stored presentation's shape
- **THEN** every control's effect is expressible in it, and none writes state that is not stored

## MODIFIED Requirements

### Requirement: Export offers the formats the product can produce, and names the one it cannot

The export control SHALL offer the formats the product actually produces: a **PDF rendered by the
product**, identical to the document on screen, and the **ATS-safe plain text**.

The PDF entry SHALL produce the product's rendered file. It SHALL NOT be satisfied by opening the
browser's print dialog, whose output depends on the reader's browser and printer settings rather
than on the document.

While an export is being produced the control SHALL say so, and SHALL NOT appear to have done
nothing. If the export fails, the candidate SHALL be told, and no file SHALL be downloaded.

A format the product does not yet produce SHALL be listed and shown as unavailable rather than
omitted, so that a candidate who needs it learns so immediately instead of searching for it.

Export SHALL remain gated by the export entitlement; choosing a template and editing SHALL remain
ungated.

#### Scenario: The offered formats are the ones that work

- **WHEN** the export control is opened
- **THEN** it offers a PDF and a plain-text export, and both produce the document

#### Scenario: The PDF entry produces the rendered file

- **WHEN** an entitled owner chooses the PDF export
- **THEN** the product's rendered PDF is downloaded, and the browser's print dialog is not opened

#### Scenario: A running export is visible

- **WHEN** an export has been requested and has not yet completed
- **THEN** the control indicates that it is running

#### Scenario: A failed export is reported

- **WHEN** an export fails
- **THEN** the candidate is told, and no file is downloaded

#### Scenario: An unavailable format says so

- **WHEN** the export control is opened
- **THEN** a format the product cannot yet produce is listed and marked unavailable, and cannot be
  chosen

#### Scenario: Export stays entitled, editing stays free

- **WHEN** an account without the export entitlement opens the editor
- **THEN** it can choose a template and edit, and the export control tells it what unlocks export
