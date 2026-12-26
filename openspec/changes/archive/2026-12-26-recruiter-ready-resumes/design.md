## Context

Sources and their weight are in `docs/resume-practice.md`. Most resume advice is opinion; the few experiments are cited as such.

## Decisions

### D1. Limits go to "still missing"

The prompt told the writer to "state what it does say" for an answer that falls short, and the writer stated the shortfall too. The resume now carries the part that was done. The product already shows `still_missing` to the candidate, so nothing is hidden from them.

Leaving out "the controller reviews them" is not a false claim as long as the verb stays true: "prepare", never "own" or "approve". The invented-details judge stays in the gate to catch an enlarged claim.

### D2. Repeated skills are removed in code

`tidySkills` drops an entry already listed in any group, and one that is the same as a certification or its short form in brackets ("CPA"). It does not drop a skill that is only a word of a certification: "Python" stays beside a Python certificate.

### D3. The headline

Advice differs: several sources, SHRM among them, recommend the target title, because recruiters search by title. Others warn against a title that was never held. The candidate's own title stays first, and a move to another field is named after it: "Science Teacher moving into Customer Education | course design, software training". That holds the target's words without claiming the job.

### D4. Measures

- `skills_repeated`: entries that repeat another or a certification.
- `summary_repeats`: the share of the summary's five-word phrases that are in a bullet.
- `limits_stated`: phrases that state a limit. A word list in English and Spanish, so it misses some and is a signal, not proof.

All three must be no worse than the baseline.

## Risks

- **Shorter summaries may prove less.** `summary_proof` stays in the gate.
- **An omitted limit may read as more than it was.** The invention judge, and the owner reading six pairs.
