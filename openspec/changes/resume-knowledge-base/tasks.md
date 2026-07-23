## 1. Schemas (libs/core)

- [x] 1.1 In `libs/core`, add `Rule` and `KnowledgeBase` Zod schemas (`id`, `dimension`
      enum of the seven values, `statement`, `rationale`; base = `version` + `rules[]`); infer TS types
- [x] 1.2 Add a schema-level check that the seven dimensions are each represented, reusable by tests

## 2. Content authoring (libs/core)

- [x] 2.1 `knowledge-base.ts`: author the canonical `KNOWLEDGE_BASE` (`version: "2026.1"`), rules
      grouped across all seven dimensions (content-sections, format-ats, dates-tense-voice,
      length-language, skills-keywords, impact-quantification, recruiter-attractiveness)
- [x] 2.2 Encode the core constraints as explicit rules: exact-keyword-verbatim + expansion,
      no keyword stuffing, grounding-in-real-experience, reverse-chronological, `YYYY-MM`/`Present`,
      tense-by-role, single-column ATS-safe, no first-person pronouns

## 3. Digest + GUIDE (libs/core)

- [x] 3.1 `build-guide.ts`: pure `buildGuide(kb) => string` rendering the prompt digest from rules
- [x] 3.2 Replace the hand-written `GUIDE` export with `buildGuide(KNOWLEDGE_BASE)`; re-export
      `KNOWLEDGE_BASE` and a `rulesByDimension(dim)` reader for UI/tests
- [x] 3.3 Ensure schemas/exports keep `libs/core` framework-free (zod only, no I/O)

## 4. Tests (libs/core)

- [x] 4.1 Parse test: `KNOWLEDGE_BASE` validates; every rule has unique `id`, `dimension`,
      `statement`, `rationale`
- [x] 4.2 Coverage test: all seven dimensions present; unknown `dimension` rejected
- [x] 4.3 Digest test: `buildGuide` output contains every rule `id`; `GUIDE === buildGuide(KNOWLEDGE_BASE)`
- [x] 4.4 Consumer test: `rulesByDimension('skills-keywords')` returns typed rules without parsing `GUIDE`

## 5. Validate

- [x] 5.1 `nx test core` and `nx lint core` green (boundary: imports nothing internal, only zod)
- [x] 5.2 `openspec validate resume-knowledge-base --strict` passes
