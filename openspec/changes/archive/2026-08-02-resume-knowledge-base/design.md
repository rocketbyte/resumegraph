## Context

The reference prototype (`../cvAnalizer`) held its resume standards inline in the prompt
strings. `domain-core` already improved on that by centralizing them in a single `GUIDE`
constant. This change goes one step further because the product's value proposition is the
_quality of the writing_ against known recruiter expectations: the rules must be auditable
(a human can read _why_ a rule exists), versioned (they evolve as conventions shift), and
consumable by more than the prompt — the UI wants to explain guidance to the candidate, and
tests want to assert against specific rules. That requires structure, not one opaque string.

## Goals / Non-Goals

**Goals:**

- One documented, versioned content authority for 2026 resume/recruiter/ATS standards, living
  framework-free in `libs/core` (zod only).
- Structured and machine-usable: rules are addressable data, each with a rationale, grouped by
  dimension (content, format, dates·tense·voice, length·language, skills·keywords, impact,
  attractiveness).
- Derive the injected `GUIDE` prompt digest from this data so agents and UI never diverge.

**Non-Goals:**

- No LLM calls, no scoring, no per-region/industry packs (MVP is one general base).
- No change to the graph, endpoints, schemas of `JobSpec`/`GapReport`/`ResumeObject`, or the
  never-invent grounding rule.

## Decisions

- **Data + digest, one source.** Model the knowledge base as structured Zod-typed data
  (`KnowledgeBase` = ordered `Rule[]` grouped by `dimension`, each `Rule` = `{ id, dimension,
statement, rationale }`) **plus** a pure `buildGuide(kb): string` that renders the prompt
  digest. `GUIDE` is the output of `buildGuide` over the canonical base — not a hand-written
  twin. Rationale: the UI and tests read the structured `Rule[]`; the agents inject the string;
  both come from the same array, so they cannot drift.
- **Versioned.** The base carries a `version` (e.g. `"2026.1"`) so a rewrite can be attributed
  to a rule set and the digest can be regenerated deterministically. Bumping rules is a data
  edit, reviewable in a diff.
- **Dimensions are fixed and total.** The seven dimensions below are the complete surface for
  the MVP; new rules attach to an existing dimension. This keeps the digest sections stable and
  the UI groupings predictable.
- **Framework-free.** No I/O, no fetch, no markdown files parsed at runtime — the base is TS
  data compiled into `libs/core`. Keeps `libs/core`'s "imports nothing internal / only zod"
  boundary intact and makes the digest deterministic and testable.

### The seven dimensions (MVP content authority)

1. **Content & sections** — what to include and in what order (contact, headline/summary,
   skills, reverse-chronological experience, education, certifications); drop objectives,
   photos, personal data, references-on-request.
2. **Format & ATS safety** — single column; no tables, text boxes, graphics, or headers/footers
   for content; standard section headings; parse-safe structure.
3. **Dates, tense & voice** — reverse chronological; `YYYY-MM`/`Present` display form; past
   tense for prior roles, present for the current role; no first-person pronouns; strong action
   verbs, no AI-slop verbs.
4. **Length & language** — length guidance by seniority; concise; consistent professional
   English (or the posting's language); no clichés/filler.
5. **Skills & keywords** — surface the posting's exact ATS keyword forms verbatim _plus_ a
   natural expansion; skills grounded in real experience; no keyword stuffing.
6. **Impact & quantification** — quantified bullets (scope, scale, %, latency, users, revenue);
   seniority shown through scope, not adjectives; outcome-first phrasing.
7. **Recruiter attractiveness** — front-load the most relevant evidence to the target role;
   tailor the summary to the posting; consistency and skimmability in the first six seconds.

## Risks / Trade-offs

- [Rules become stale as conventions shift] → the `version` field + rules-as-data make updates a
  reviewable diff; regenerating the digest is deterministic.
- [Digest and structured data drift] → there is no separate digest source; `buildGuide` renders
  from the same `Rule[]`, covered by a test asserting every rule id appears in the digest.
- [Scope creep into scoring/ATS-simulation] → explicitly a Non-goal; this capability documents,
  it does not grade.

## Migration Plan

Additive to `libs/core`. The `GUIDE` export changes from a hand-written literal to
`buildGuide(KNOWLEDGE_BASE)`; its consumers (only the agents, not yet built) are unaffected —
they still `import { GUIDE }`. No data migration. Rollback = revert the library change and
restore the literal `GUIDE`.

## Open Questions

- Exact length-by-seniority thresholds and the canonical action-verb allow/deny lists — fill
  during authoring from current recruiter guidance; they are data, changeable without touching
  code.
