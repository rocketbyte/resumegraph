# Design — global-resume-sync

## D1. "This resume" means the resume as its owner sees it

`shownResume(result, presentation)` is the writer's resume with every edit applied (the same
`applyPresentation` the editor and the export use). `finishedResume` then drops what isn't
finished:

- entries that are unfilled, or invalid on their own (a role with no title);
- empty bullets, skill items and certifications;
- custom sections with no entries.

A resume with no name is refused (`400 invalid_resume`).

## D2. What the merge does per field

| Field                           | Record lacks it         | Both have it, same (normalised) | Both have it, different                                          |
| ------------------------------- | ----------------------- | ------------------------------- | ---------------------------------------------------------------- |
| name, email, phone, location    | added                   | kept                            | conflict (`profile`), record's value until resolved              |
| headline, summary               | added                   | —                               | record's value stands (tailored text is not a fact to reconcile) |
| role location (matched role)    | added                   | —                               | record's value stands                                            |
| links                           | union by `normalizeUrl` | kept once                       | both kept (different addresses)                                  |
| achievements, courses, passions | union by title          | kept once                       | —                                                                |
| languages                       | union by name           | record's level stands           | —                                                                |
| custom sections                 | added (id made unique)  | entries unioned by title        | —                                                                |
| section headings                | added                   | —                               | record's rename stands                                           |

Normalisation: emails are compared case-insensitively, phones by digits and `+`, other values
by the existing `flatten`. So a difference in case or formatting is neither a conflict nor an
addition.

`applyMergePlan` returns `added` (one path per addition), and `summarizeMerge` counts it by
applying. That makes the apply function the single definition of "what this merge adds", so
the summary cannot promise more than the apply does.

## D3. Keeping the record when writing from it

`carryFromRecord(record, written)` runs after the writer, only for
`resume_source === 'career_profile'`:

- **Contact:** fills each missing field from the record. The writer's value stands when it
  has one.
- **Links:** adds the record's links that are missing, by normalised address.
- **Name:** takes the record's.
- **Candidate-only sections:** become a first presentation on the default template, holding
  `append` edits (`ref: record-<section>-<i>`, author `candidate`), `section` edits for custom
  sections, and `set` edits for `section_headings.<id>`.

These are overlay edits rather than fields on the writer's result. That keeps the result the
model's output, and makes the carried sections behave exactly like sections typed in the
editor.
