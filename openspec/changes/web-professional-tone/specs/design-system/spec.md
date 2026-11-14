# design-system — delta

## ADDED Requirements

### Requirement: Progress is shown without a character

The web application SHALL NOT draw a mascot or character. Where the candidate waits or is guided,
the screen SHALL show the work itself (a phase list, a score, a question) or a spinner, and MAY
show a section icon as a visual anchor.

#### Scenario: The wizard analyses a posting

- **WHEN** the tailoring wizard is reading a resume against a posting
- **THEN** it shows the analysis captions and an icon in its halo, and no character

#### Scenario: The coach writes the resume

- **WHEN** the interview coach is writing the resume from the answers
- **THEN** it shows a spinner and the caption that is announced, and no character

### Requirement: The app speaks professionally

The web application's copy, in every locale, SHALL state the candidate's situation and the next
step plainly. It SHALL NOT use exclamation marks to cheer, slang, or a first-person character
voice.

#### Scenario: A candidate finishes several assessments

- **WHEN** the assessments page shows the next test after three are done
- **THEN** its heading states the count without an exclamation mark or praise

#### Scenario: The coach introduces itself

- **WHEN** the interview coach's welcome is shown
- **THEN** it explains what happens to the answers in the product's voice, not as "I"

## REMOVED Requirements

### Requirement: A buddy shows what the app is doing

**Reason**: The owner wants the app to look and sound like a professional tool that candidates
trust with their resume; an animated avocado works against that.

**Migration**: Each place that drew the buddy shows its phase list, score, question card, a
spinner or a section icon instead (see `Progress is shown without a character`). The buddy
components and their keyframes are deleted.

### Requirement: The marketing site shows no buddy

**Reason**: With the buddy removed from the app there is nothing for the marketing site or its
screenshots to hide.

**Migration**: The screenshot capture drops its rule that hid the buddy; `Progress is shown
without a character` covers the app the screenshots are taken from.
