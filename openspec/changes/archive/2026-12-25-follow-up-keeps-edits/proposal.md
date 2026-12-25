## Why

A finished resume lists what it still does not evidence and offers "If you do have any of them, tell us where, and we'll rewrite the resume to include them". When the candidate accepts, the resume is rewritten, but the changes they made in the editor are stored by position ("the first role's bullets") and are laid over the new text as if nothing had moved. Reproduced against the real routes with a fake model:

- **The new answer does not appear.** If the candidate had edited that role's bullets, their old list covers the new one. The page is unchanged, while the score and the requirement count say the gap is closed.
- **Text moves to another employer.** If the writer returns the roles in another order, the candidate's bullet for Acme is shown under Globex. The product then states something false on a resume, which is the one thing it promises never to do.
- **A failure takes the finished resume away.** If the rewrite fails, the finished resume is marked failed. The library shows it as failed and opening it starts another rewrite instead of showing it.

## What Changes

- When a finished resume is rewritten, every edit and every line format follows the entry it was made on, never its position. What the candidate changed stays as they left it.
- In a role whose bullets the candidate changed, the bullets written from the new answers are added after theirs, so the answer always shows.
- A changed entry the new version no longer has is kept as the candidate's own addition instead of being lost or moved.
- A finished resume stays finished while it is rewritten. The new version, its answers and the moved edits replace the old ones together, once the writer succeeds. A failure changes nothing.
- "Try again" after a failed follow-up sends the answers already typed. If the first attempt did succeed and only the connection dropped, it opens the resume instead of rewriting it again.
- The offer says that the candidate's own changes stay, and the failure says that the resume has not changed.

## Non-goals

- No change to the writer's prompt, model, schema or input. The writer still works from the source resume and the answers, not from the edited page.
- No change to a first interview, to a resume written without one, or to retrying a run that never produced a resume.
- **Follow-ups on a translated resume.** The writer answers in the source resume's language, so a resume switched to another language comes back in the first one while still labelled with the second. That happens today and needs its own change.
- **The same resume open in two places.** An editor left open in another tab can still save edits made on the older text. That needs a version check on saving, and is also a separate change.
- No repair of resumes already affected: the stored edits do not say which text they were made on.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `template-editing`: what happens to a candidate's edits and formats when the text under them is rewritten.
- `runs-api`: rewriting a finished resume is all or nothing.
- `failure-audit`: a failed follow-up is retried with the answers already typed.

## Impact

- **Code**: `libs/core` (one pure function), `apps/api` (`routes/runs/write.ts`), `apps/web` (`useRun`, two messages in English and Spanish). No port, adapter, endpoint, schema or dependency is added. `apps/api/README.md` gains a line in the retry table.
- **Cost**: no new model call. One is avoided when a dropped connection is retried after the rewrite succeeded. The existing limit on rewrites still applies.
- **Personal data**: no new data, store or retention. The answers of a follow-up that failed are no longer stored; they stay in the open page until it is closed. Everything is still deleted with the run.
- **Depends on**: `tailor-wizard-polish` (#140), `editor-style-panel` (#166), all applied.
