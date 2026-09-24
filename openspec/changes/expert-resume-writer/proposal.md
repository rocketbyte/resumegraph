# expert-resume-writer

## Why

The pipeline is honest — it does not invent — but it writes like a careful generalist, not like a
recruiter who knows the field. Measured against what a professional résumé writer delivers, five
things fall short:

1. **Relevance is not the organizing principle.** Bullets keep the order the source resume gave
   them, so a role's best evidence for _this_ job can sit fourth. Nothing tells the writer how many
   bullets a role deserves, so old, irrelevant roles keep all their bullets and the page gets long.
2. **The voice drifts to jargon.** The only language rule bans four "AI-slop" verbs; nothing asks
   for plain, human sentences.
3. **The summary rule is one line** ("2-3 lines, target title, strongest evidence") and produces
   generic summaries.
4. **No node knows the profession.** `job_analyst` extracts requirements but not _what success
   looks like in this field_, so `gap_analyst` asks generic questions ("tell me about X") where a
   recruiter in accounting would ask for close time and audit findings, and the writer cannot
   express results in the field's own measures.
5. **"Never invent a metric" is only an instruction.** Nothing checks it. A figure the model
   rounds, derives or imagines reaches the resume, and from there the career record.

All of this has to hold **without adding model calls**: output tokens are ~71% of a run's cost
(`llm-cost-optimization`), and a critic pass would add a third of a run.

## What Changes

- **Role profile.** `job_analyst` (Haiku tier) additionally returns `role_profile`: the field and
  specialty, and up to five ways a recruiter in that field judges results. ~100 output tokens on
  the cheapest tier; it rides into both later nodes inside the job spec they already receive.
- **Questions a field expert would ask.** `gap_analyst`'s prompt gains a short question-craft
  brief: probe the field's success measures, ask what/where/tools/result in plain words, one
  answerable question per gap, never leading.
- **The writer works as an expert recruiter**, in an explicit order: summary to a defined
  structure; every role kept with its employer, title and dates, bullets **ordered by relevance to
  the posting**, rewritten in plain language, duplicates merged, and irrelevant ones cut to a
  **bullet budget by recency**; keywords placed where they are proven; results in the field's
  own measures, never invented.
- **Checks in code, not in tokens:**
  - **Every stated fact is verified** against the resume, the answers and the career record:
    figures, employers, job titles, years, certifications and schools. A violation is sent back
    inside the writer's existing repair budget, by location only. Years of experience are
    accepted when the entries' own dates support them.
  - **Stuffed skills are removed** in code, at no cost: a skill the candidate never mentioned
    (a posting keyword copied into the skills list) is dropped.
  - **The bullet budget is enforced** after generation: a role over its budget keeps its first
    (most relevant) bullets and every bullet written from an answer; placements are re-indexed.
  - **Quality signals** — must-have keyword coverage, lead-bullet relevance, jargon phrases,
    first person, summary length, bullets trimmed, skills dropped — are recorded as counts on the writer's span, so quality is measured
    in production, not guessed.
- **Knowledge base v2026.2**: new rules for relevance ordering, the bullet budget, cutting
  irrelevant bullets, plain language, summary structure, keyword placement, sourced figures and
  domain expertise; a longer jargon list. Numbers in the rules come from the same constants the
  code enforces.
- **The cover letter** gets the same figure check and its own slice of the rules (keywords,
  impact, field expertise) in place of the full rulebook.
- **A quality gate on the live smoke test** (runs only with an API key): no unsupported fact,
  no jargon, no first person, a summary of 20–90 words, relevance-led roles, a role profile.
- **Each node receives only the guide it uses**, rendered by `buildGuide` from the same knowledge
  base: `job_analyst` the keyword rules, `gap_analyst` keywords and impact, the writer everything
  except the layout rules the template already owns.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cover-letter`: letter figures are verified; the letter carries its own slice of the guide.
- `tailoring-pipeline`: role-aware prompts, per-node guide slices, figure/employer verification,
  bullet budget enforcement and quality signals.
- `resume-knowledge-base`: v2026.2 rules; `buildGuide` renders a subset of dimensions.
- `domain-model`: `JobSpec.role_profile`; `TailoredResume.changes` is bounded.

## Impact

- `libs/core`: `knowledge-base.ts`, `build-guide.ts`, `job.ts`, `tailoring.ts`, new
  `resume-quality.ts` (budget, figure/employer checks, quality signals) with tests.
- `libs/agents`: `prompts.ts`, `nodes/writer.ts`, `cover-letter.ts`, the gated smoke test; tests.
- `apps/marketing`: Spanish renderings of the new and revised rules (the blog publishes all).
- No API, port, adapter or UI change. Stored runs parse unchanged: `role_profile` defaults empty.
- **Cost.** No new call. Measured system-prompt sizes (≈ chars ÷ 4), before → after:
  `job_analyst` 683 → 343, `gap_analyst` 706 → 628, `writer` 1,075 → 1,796. Added besides: the
  role profile (~160 tokens of schema and ~100 output tokens on the Haiku node; ~60 input tokens
  in each later node's job spec). The writer's +~720 input tokens cost about what ~145 output
  tokens do at a 5:1 output/input price ratio; the bullet budget and the bounded `changes` list
  are expected to remove more output than that on any résumé with older roles (two old roles
  trimmed to two bullets is ~150–300 output tokens). Expected net: roughly flat per run, and
  lower on long résumés. `usage` per node is already logged, so this is verifiable on the first
  real runs. A figure/employer repair costs a writer call; its count is on the span.
- **PII.** No new storage or transmission. Corrections name locations (`experience[1].bullets[2]`)
  and never text; span attributes are counts. `role_profile` describes the posting, not the
  candidate.
