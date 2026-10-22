# cover-letter-composer — Design

## Context

Comparable products (Jobscan, Kickresume, Rezi) ask for a resume and the job, with optional
direction (who to address, what to emphasize), and show the letter as a one-page business letter.
Guidance used here:

- **NN/g on wizards:** name the steps and show where you are.
- **NN/g on motion:** a modal moves in 200–300 ms and leaves faster, ease-out.
- **W3C APG on dialogs:** focus moves in, is trapped, and returns to the trigger on close.

## Decisions

### 1. One modal, three named steps

The steps are Source, Details and Letter, shown as a step row. Each step names its own action
("Continue", "Write my letter"). Moving between steps is a 200 ms fade and slide in the direction of
travel. Reduced motion shows the change without movement. The modal is picker-sized for the first
two steps and widens for the sheet. A resume row advances on a single press, because the choice is
the action. The posting tab needs text, so it continues with a button.

### 2. Notes steer and never ground

The writer's prompt receives the notes under their own heading, and the system prompt says a note
may choose the addressee and the emphasis, but no claim may come from it. The grounding rule is
unchanged: the resume or record, plus confirmed answers, are the only evidence.

### 3. A posting letter is grounded in the career profile

With no run, the evidence is the candidate's career profile, rendered as resume text the same way the
runs route grounds a tailoring from the record. There are no answers. No career profile means the
request is refused with `no_career_profile`, before anything is reserved. The posting is read by the
job analyst alone, not by the full analyze step, because the letter needs the job spec and not a gap
report.

### 4. The sheet is the app's page

US Letter (8.5in), which the templates and export already use, scaled to fit with `useFitZoom`, with
one-inch margins and block format. The date is the letter's creation date. The sender is the
signature. Copy as text stays. What the writer could not ground stays on the letter's record (`still_missing`)
and is not shown, so the page shows only the letter.

### 5. Entry points keep working

`/cover-letters?run=<id>` (the documents' "Write letter") opens the composer on Details with that
resume chosen. `?letter=<id>` opens that letter's sheet.
