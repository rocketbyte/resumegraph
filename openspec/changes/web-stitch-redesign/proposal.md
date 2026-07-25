# Proposal: web-stitch-redesign

## Why

The redesign wave (#14–#18) built the right **structure** — tokens, shell, workspace, library,
letters — but it was authored without a visual reference. A high-fidelity design now exists
(Google Stitch project **"Modern AI Resume Builder"**, 6 screens: Tailor to Job Flow, AI Mock
Interview Step, Review Tailored Resume, Resumes & Cover Letters Dashboard, plus mobile variants),
and the shipped UI does not match it: a different palette, a text-label stepper instead of the
iconographic progress rail, a single-question form instead of the designed **chat**, and a
single-column review instead of the split preview + AI Insights.

The interview is the sharpest gap. The design presents it as a **conversation** — the coach's
question in a bubble, the candidate's answer in a bubble opposite, with the position in the set
visible at all times. Today the candidate sees one isolated question and no sense of how far
along they are, which reads as a form, not an interview.

The hard constraint is that **none of this may cost a token more**. The design's voice coach and
"real-time confidence" panel imply new model calls; they are deliberately not built. Every panel
the design shows is instead rendered from data the pipeline **already computes and already pays
for** — the static `deriveQuestions` output, the `JobSpec`, the `match_score`, and the writer's
`changes` / `still_missing`. Two of those (`JobSpec`, `changes`) are computed today and then
discarded at the response boundary; surfacing them is a serialization change, not a model change.

## What Changes

- **MODIFIED** `design-system` (owner #14): token **values** retuned to the Stitch spec (primary
  `#4441c4`, the surface-container ramp, the 4/8/16/24/40/64 spacing scale, Hanken Grotesk display
  - Inter body), and the primitive set extended with the shapes the design uses — chat bubble,
    icon-rail stepper, glass panel, score ring, segmented filter. Contract is unchanged: semantic
    tokens only, light default, dark override, WCAG AA in both.
- **MODIFIED** `app-shell` (owner #16): sidebar and top bar restyled to the design — brand block
  with plan line, icon nav rows with a filled active state, the plan/upgrade block pinned to the
  bottom, and a top bar with search, primary **Create New** action, and account cluster.
- **MODIFIED** `tailoring-ux` (owner #10, previously modified by #17): the interview becomes a
  **chat transcript** — every answered question stays visible as a question/answer bubble pair,
  the live question is a coach bubble, and each carries **"Question N of M"**. The stage rail
  becomes the designed three-icon progress rail, and Review becomes the split resume-preview +
  AI Insights layout (score ring, key improvements, ungrounded items).
- **MODIFIED** `auth-experience` (owner #15): the signed-out entry surface adopts the same brand
  mark, type scale, and panel treatments as the authenticated app. It is the **only** screen an
  unauthenticated visitor can reach, so leaving it on the superseded design would have meant the
  redesign was invisible to anyone not already signed in.
- **MODIFIED** `runs-api` (owner #6): `CreateRunResponse` gains an optional `job` summary
  (`title`, `company`, `seniority`, `keywords`) projected from the `JobSpec` the analyze segment
  **already produced**, so the design's "Target Job" panel is real data rather than a mock.

## Impact

- **Owner:** owns no capability. Modifies five, each named above with its owning change. No new
  port, no new adapter, no new collection, no new endpoint.
- **Cost:** **zero change to LLM spend.** No new prompt, no new node, no new call site, no schema
  field the model must fill. The interview questions remain exactly the static
  `deriveQuestions(gap_report, job_spec)` output — the chat is a presentation of that array and
  sends nothing to a model. The `job` summary is a projection of an object already returned by
  `job_analyst` and already persisted; adding it to the response costs bytes, not tokens. The
  design's voice coach and live-confidence panel are **explicitly not built** because they cannot
  be served without new calls; the Live Feedback card is instead populated from `match_score`,
  per-requirement `evidence`, and the static `GUIDE` knowledge base. `libs/agents` and
  `libs/core`'s LLM-facing schemas are untouched — verified by the unchanged prompt/pipeline tests.
- **PII:** no widening. The chat transcript holds answers in component state for the duration of
  the run exactly as the single-question form did, and submits them in the same one batch to the
  same endpoint. The new `job` summary is job-posting data, not candidate data. Listing surfaces
  stay summary-only; retention is unchanged and remains owned by `pii-retention-deletion` (#20).

## Non-goals

- No voice interview, no speech-to-text, no live LLM coaching, no "AI Assistant" command bar —
  each needs model calls the cost constraint forbids.
- No Templates gallery and no Job Tracker. Both appear in the design's sidebar; Templates is
  `template-gallery-export` (#21) and Job Tracker is unplanned. Shipping dead nav is worse than
  omitting it, so they are omitted rather than stubbed.
- No change to question **generation**: `deriveQuestions`, the gap analyst, and the graph are
  untouched. Only how the questions are presented changes.
- No PDF/DOCX export buttons beyond what exists (copy-as-text); export is #21.
- No change to any authentication _behavior_ — the sign-in methods, the reset flow, and the token
  verifier are untouched. `auth-experience` is modified for presentation only.
