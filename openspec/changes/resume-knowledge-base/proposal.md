# Proposal: resume-knowledge-base

## Why

The product is an **AI HR assistant** that writes resume content to the standards a 2026
recruiter and ATS actually screen on. Today that knowledge lives as a single opaque `GUIDE`
string introduced by `domain-core`. That is not enough: the rules for _what to include, how
to phrase it, dates and tense, format, length, language, skills and keyword surfacing, and
what makes a resume attractive to a recruiter_ must be **documented, versioned, and
machine-usable** — cited so a human can audit them and structured so both the agents and the
UI can consume them from one place.

This change promotes that knowledge into a first-class capability in `libs/core`: a
framework-free, versioned **resume knowledge base**. The existing `GUIDE` constant becomes a
compact prompt digest _derived from_ this knowledge base rather than an independent copy, so
there is exactly one content authority.

## What Changes

- **ADD** capability `resume-knowledge-base` in `libs/core` — a documented, versioned rulebook
  covering: content/sections, formatting/ATS-safety, dates·tense·voice, length·language,
  skills·keyword surfacing, impact/quantification, and recruiter attractiveness. Each rule
  carries a short rationale/provenance note. Exposed both as structured data (for the UI and
  tests) and as the injected prompt digest (for the agents).
- **MODIFY** `domain-model`'s "Shared ATS guide constant" requirement: `GUIDE` SHALL be
  produced from the knowledge base (single source), not authored independently.
- No change to the agent graph shape, endpoints, or the never-invent constraint. `agent-pipeline`
  (now order 5) continues to inject `GUIDE`; it now transitively depends on this knowledge base.

## Impact

- **Owner:** this change owns the `resume-knowledge-base` capability. `GUIDE` remains defined
  in `domain-model` (owned by `domain-core`) but its _content authority_ moves here via a
  MODIFIED delta — no second copy of the rules anywhere.
- **Consumers:** `agent-pipeline` (prompt injection), `web-tailoring-flow` (surfacing "why"
  guidance to the candidate), `template-gallery-export` (ATS-safe rendering assumptions).
- **Cost:** none. This is static domain content; it adds no LLM calls. It _shapes_ the writer's
  output but does not itself call the model.
- **PII:** none. The knowledge base contains no personal data — it is generic guidance. It sits
  entirely outside the PII boundary and needs no retention/delete handling.

## Non-goals

- Not a scoring/ranking engine and not an ATS simulator — it documents the rules; it does not
  grade a finished resume.
- Not per-industry or per-region rule packs for the MVP — one general 2026 knowledge base;
  segmentation can come later as a MODIFIED delta.
- Does not change agent behavior beyond sourcing `GUIDE` from here; prompts are ported in
  `agent-pipeline`.
