## Why

The writer adopted in `ai-cost-and-speed` scores well on its own benchmark and still writes things a recruiter would hold against the candidate. All 36 final resumes were checked against published recruiting advice (`docs/resume-practice.md`), beside the 36 of the earlier writer:

- **It states the candidate's limits.** "Trains two staff accountants without direct reports; the controller handles their appraisals", "Word and filing as areas to build". A rough text search finds such wording in 10 of 36 resumes, 6 before.
- **The summary copies the bullets.** 15% of its five-word phrases are word for word in a bullet below it, 6% before.
- **Skills repeat.** Overlapping entries in 7 resumes, none before; certifications listed again as skills in 9, 4 before.
- **A career change is not explained.** The headline gives the old title alone, and the reader has to guess the move.

Nothing measured any of this, so tuning toward the gates made it worse.

## What Changes

- The resume states what was done. A limit the candidate mentioned in an answer goes to "still missing", which the candidate sees, and never into the resume. A claim is not enlarged by leaving the limit out.
- The summary says who the person is and what connects them to this job, in two to four sentences, without copying a bullet.
- Each skill is listed once, and a certification only under certifications.
- When the job is in another field, the headline names the candidate's own title and the move.
- The benchmark measures these faults.
- `docs/resume-practice.md` records the evidence, how strong it is, and where sources disagree.

## Non-goals

- No change to models, to the bullet limits, or to templates.
- No change to the `figures_kept` gate. It counts every figure of the source, also those a good resume cuts as irrelevant, so it deserves a review, but not in the same change that would benefit from it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `resume-knowledge-base`: rules on limits, the summary, repeated skills and a change of field.
- `tailoring-pipeline`: the writer keeps limits out, and repeated skills are removed in code.
- `ai-benchmark`: measures of what a recruiter would hold against a resume.

## Impact

- **Code**: `libs/core` (rules, one pure function), `libs/agents` (writer prompt and node), `apps/api` (benchmark), `apps/marketing` (the articles show the rules, in Spanish too). No port, adapter, endpoint or dependency.
- **Personal data**: no new storage, retention or deletion impact. The benchmark uses made-up people only.
- **Cost**: cover letters read some of the same rules, so both steps are measured again. Paid, and needs the owner's approval of a budget first.
