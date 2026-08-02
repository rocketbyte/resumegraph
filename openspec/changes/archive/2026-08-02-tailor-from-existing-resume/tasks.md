# Tasks: tailor-from-existing-resume

## 1. Intake panel (`tailoring-ux`, MODIFIED)

- [x] 1.1 Delete the paste `Textarea` and the "or paste it" divider from `IntakePanel`.
- [x] 1.2 Load the candidate's runs on mount through an injectable client
      (`Pick<ResumeClient, 'listRuns' | 'getRun'>`), keep only `status === 'done'`, take the three
      most recent.
- [x] 1.3 Render them as a single-select `radiogroup` of chips under an "or select existing"
      divider, labelled by `target_role` with a dated fallback; omit the section entirely when the
      list is empty or fails to load.
- [x] 1.4 Selection and file clear each other; Continue is gated on (file **or** selection) **and**
      a job description.
- [x] 1.5 On submit with a selection, fetch that run and start the new tailoring from
      `resumeToText(result)`; report inline and start nothing when the run has no result.
- [x] 1.6 Style the chips on design-system tokens — selected state carries an icon and weight, not
      color alone; focus ring on the label, since the radio itself is visually hidden.

## 2. Tests

- [x] 2.1 Chips list at most three, newest first, and exclude unfinished runs.
- [x] 2.2 Selecting one enables Continue and submits the tailored text as `resume_text`.
- [x] 2.3 A file clears a selection and a selection clears a file.
- [x] 2.4 No paste field is present.
- [x] 2.5 An empty list and a failed list both still allow upload.
- [x] 2.6 A selected run with no result reports an error and starts nothing.
- [x] 2.7 `apps/web/src/test-setup.ts`: polyfill `Blob.arrayBuffer` (absent in jsdom) so the
      existing flow specs can drive intake through the real upload path.

## 3. Sequencing

- [x] 3.1 ROADMAP: this change occupies #20; `pii-retention-deletion` → #21,
      `template-gallery-export` → #22, `latex-render-service` → #23.
- [x] 3.2 `openspec validate tailor-from-existing-resume --strict` passes.
