## Context

A run holds the writer's `result` and the candidate's `presentation`, an overlay of edits and formats addressed by path (`experience.0.bullets`) or by slot (`{ base: 0 }` in a `reorder`, `base` in a `hide`). Both index the writer's lists. `applyPresentation` lives in `@resumekit/schema`, which this repo pins and does not edit.

`POST /runs/:id/answers` and `POST /runs/:id/retry` share `rewrite` in `apps/api/src/routes/runs/write.ts`. `prepare` stores the merged answers and sets `writing`; `produce` stores the new `result` and leaves `presentation` as it was; `failWrite` sets `failed`. This was right while a rewrite only ever ended a first interview, when there was no result and no overlay.

The writer is told to keep every role with its employer, title and dates, but nothing enforces the order, and it groups and names skills as it likes.

## Goals / Non-Goals

**Goals:**

- No edit ever applies to an entry it was not made on.
- Nothing the candidate typed is lost.
- The answer they just gave is on the page.
- All of it deterministic and testable without a model.

**Non-Goals:**

- Merging the candidate's wording with the writer's new wording inside one field.

## Decisions

### D1. Move the overlay; do not feed the edited resume to the writer

A pure function in `libs/core` takes the previous result, the overlay and the new result, and returns the overlay for the new result.

Alternative: give the writer the resume as edited and start a new overlay. It is less code, but the writer would be free to reword or cut what the candidate typed, it changes the input of the most expensive call, and it could only be judged with paid runs. Alternative: drop the overlay and warn. It loses the candidate's work.

### D2. An entry is recognised by what it is

Base entries are paired between the previous and the new result, never using the edited text:

| Section          | Same entry when                                           |
| ---------------- | --------------------------------------------------------- |
| `experience`     | same `roleKey` (employer, title, dates; `attribution.ts`) |
| `education`      | same school, degree, field                                |
| `skills`         | same category, normalized                                 |
| `links`          | same address (`normalizeUrl`)                             |
| `certifications` | same text, normalized                                     |

Repeated keys pair in order, identical entries first. What is still unpaired is matched once more on a looser identity, only when one entry on each side has it: a role on employer, start and end (any wording of "Present" alike), since a translated resume comes back in its first language with other titles and would otherwise keep an edited role as a second copy of itself; a degree on school and degree; a skills group on its set of skills, so that a renamed group stays hidden. Names beyond the Latin script are compared whole, since `roleKey` drops their letters.

A changed entry that was also hidden and has no pair is not added back: it was not on the page, and an addition cannot be hidden.

`set` paths, format paths, `reorder` slots and `hide` indexes are rewritten through this pairing. A path into an addition moves by the change in the base list's length, since additions sit after the base entries. Paths with no index (`summary`, `contact.email`, `section_headings.*`) are kept as they are: what the candidate wrote there stands. Additions, sections, the template, style, spacing, photo, language and watermark do not change.

### D3. Bullets: the candidate's list, then the new answers

When an edit covers a paired role's bullets, the new value is the list as it was shown, followed by the bullets the new result placed for requirements the previous result had placed nothing for, read from `answer_placements`. A bullet the list already states (`normalizeBullet`) is not added again. Comparing the two results, rather than using the request's answers, gives the same outcome for a retry, which sends none.

A role with no bullet edit takes the new bullets whole. A format on a single bullet is kept only while that position still reads the same; otherwise it is dropped, because it would emphasise another sentence.

### D4. An edited entry with no match becomes the candidate's own

If an entry holding a `set` edit has no pair in the new result, the entry as it was shown is added back as an `append` authored by the candidate, with an unused `ref`. A `reorder` slot that named it names the addition. For a skills group, items the new result already lists are left out, and an empty group is not added, since the writer often renames groups. An entry that was only hidden needs nothing when it is gone. One the writer both renamed and changed (a skills group with other skills, a reworded certification) cannot be recognised, and shows again.

The result is checked with `ResumeEditsSchema` and by applying it, as `PUT /runs/:id/presentation` does. If either fails, the rewrite fails and the resume stays as it was (D5).

### D5. A finished run is untouched until the new version is ready

For a run that has a `result`, `prepare` writes nothing. On success `produce` reads the run again, moves the overlay as it is **then**, merges the new answers onto the answers held **then**, and stores `result`, `presentation`, `answers` and `status: 'done'` in one update. On failure nothing is stored.

Staying `done`, rather than going to `writing` and back, also means an instance that dies mid-rewrite leaves nothing to recover. Alternative: restore the previous status and answers on failure. It needs a second write that can itself fail.

A run already left `failed` with a result by the old behaviour keeps its retry: it passes the `409` check, takes this same path and ends `done`.

### D6. The app resends the answers it still holds

The failure of a follow-up is recorded as `run.write` with `retry: 'resend'`, because the server holds no failed run to retry. `useRun` remembers that the failed step was a follow-up. "Try again" reads the run first: if none of the answered requirements is still in `questions`, the rewrite had succeeded and the resume opens; otherwise the same answers are sent again. Other failures keep their present path.

## Risks / Trade-offs

- [A field the candidate edited does not get the writer's improvement] → Intended. Their wording wins, and the answers' bullets still arrive (D3).
- [A placement names an entry but no bullet, so D3 cannot tell which bullet is new] → The prompt asks for the index and repair keeps it. When it is missing in an edited role, nothing is added, as `harvestAnswerBullets` already does. It is not guessed.
- [A new bullet lands in a role the candidate hid] → The role stays hidden. The editor shows it as hidden and can restore it.
- [An edit saved between the second read and the store is overwritten] → The window shrinks from the whole rewrite, one to two minutes, to milliseconds. Closing it belongs to the two-tab change named in the proposal.

## Migration Plan

No data migration. The API can ship before or after the web app: the old app after a failed follow-up asks the questions again, since the run is `done` and they are still open. Rollback is reverting the code; stored overlays keep the same schema.
