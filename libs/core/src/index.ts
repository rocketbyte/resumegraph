// @cvgs/core — framework-free domain layer (zod only).
export * from './lib/core.js';

// Domain schemas + inferred types (single source of truth).
export * from './lib/job.js';
export * from './lib/gap.js';
export * from './lib/resume.js';
export * from './lib/tailoring.js';

// 2026 recruiter/ATS knowledge base + the derived GUIDE digest.
export * from './lib/knowledge-base.js';
export * from './lib/build-guide.js';
export * from './lib/guide.js';

// PII convention + personal-data types.
export * from './lib/pii.js';

// Errors + parse helpers.
export * from './lib/errors.js';

// HTTP contract for the runs API (shared by api + web).
export * from './lib/runs-contract.js';

// Run → summary projection (PII-free), used by RunStore adapters.
export * from './lib/run-summary.js';

// Cover letter contract (structured, grounded).
export * from './lib/cover-letter.js';

// User account profile.
export * from './lib/user.js';

// The tailored resume's match, derived from a finished run (no LLM call).
export * from './lib/match-score.js';

// A pasted job posting, rendered as readable prose and marked with the run's
// own findings (pure, no LLM call).
export * from './lib/job-posting.js';

// Whether a résumé's dates read in the order a recruiter expects (pure).
export * from './lib/resume-dates.js';

// Resume templates + the presentation overlay (no LLM, no framework).
export * from './lib/collections.js';
export * from './lib/template.js';

// Plain-text serialization of a resume (one definition; server and client).
export * from './lib/resume-text.js';

// The candidate's accumulated career record — NOT the account profile.
export * from './lib/career-profile.js';

// Folding a resume into that record: the plan, its validation, its application.
export * from './lib/merge.js';

// Where an answered experience happened — the role the candidate named.
export * from './lib/attribution.js';

// Checking the writer put answered experience under the role that was named.
export * from './lib/placement.js';

// What the writer is held to, checked in code: bullet budget, sourced figures,
// known employers, and style signals (pure, no LLM call).
export * from './lib/resume-quality.js';

// Carrying that answered experience back into the career record.
export * from './lib/enrich.js';

// A merge worked out but not yet applied (server-side, expiring).
export * from './lib/pending-merge.js';

// Billing plans + usage.
export * from './lib/plans.js';

// Parsing an untrusted "buy this one" request into a catalog selection.
export * from './lib/checkout-intent.js';

// Purchase records (no payment instrument data — see the schema's note).
export * from './lib/purchase.js';

// Resume/job intake contract.
export * from './lib/intake.js';

// Guests: limits and contracts for working before sign-up (#117).
export * from './lib/guest.js';

// Ports (interfaces implemented by adapters).
export * from './lib/ports/index.js';
export * from './lib/export-contract.js';

// The subscription lifecycle and the one availability rule (meter + UI).
export * from './lib/billing/lifecycle.js';
export * from './lib/billing/availability.js';

// Entries of the career profile a resume does not carry yet (pure).
export * from './lib/library.js';

// Failed processes, audited for retry (process-failure-audit, #96).
export * from './lib/failure.js';

// What is kept, for how long, and why; account deletion and the data export (#28).
export * from './lib/retention.js';
export * from './lib/account-deletion.js';

// A run's resume as its owner sees it, finished entries only.
export * from './lib/finished-resume.js';

// What a resume written from the career record keeps of it.
export * from './lib/from-record.js';

// Translating a resume, and keeping every language as a version (#100).
export * from './lib/translation.js';
