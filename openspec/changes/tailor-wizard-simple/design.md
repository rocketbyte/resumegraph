# tailor-wizard-simple — Design

The approved mockup is the design canvas "Tailor Wizard Redesign" (four screens).

## Steps and the header

`WizardStep` keeps its six internal values (they follow `useRun`'s phases); only what is shown
changes. Each maps to one of four visible steps:

| internal          | shown as        | n of 4 |
| ----------------- | --------------- | ------ |
| resume            | Your resume     | 1      |
| job               | The job         | 2      |
| analysis/coaching | A few questions | 3      |
| building          | Writing         | 4      |
| template          | Ready           | 4      |

The header is the brand on the left, "<name> · n of 4" over a four-part bar in the centre, and a
text button on the right: _Close_ before a run exists and once it is done, _Save and exit_ while a
run is in flight (the leave dialog already says nothing is lost).

## Layout

`Scene` centres a 34px heading and a one-line lede over the content, at one of three widths:
`narrow` (520px: resume, match), `medium` (720px: the question, the job) and `wide` (building,
ready). Steps render their own actions: one full-width primary, then links.

## Skipping

`useRun` gains `skip()` — drop any answer for the current question and advance, submitting at the
end — and `writeNow()` — submit what has been answered (nothing, from the match screen). The
endpoint already takes any subset of answers, so a skipped requirement simply stays uncovered.

## Where it happened

The wizard's own picker: the run's `role_options` as tiles (company, then title · years), toggled
like the dialog's checkboxes so one answer can name several jobs, and a "Somewhere else" tile that
reveals the three existing non-role kinds (outside work, a job not listed, across my career). No
job is preselected: an answer filed under the wrong employer becomes a false bullet, so the choice
stays required whenever the run offers roles.

## Ready

The tailored resume rendered in the chosen template beside the panel. _Change template_ opens the
existing template strip in a dialog; choosing still saves the presentation. _Download PDF_ uses the
export endpoint and says so if it fails (no print fallback inside the wizard); guests see the
account note instead. _See all changes_ appears only when there are more than three.

## Motion

Only what explains a change: the step slide, the score filling, the bar. No confetti, halo or
scanner; reduced motion still holds.
