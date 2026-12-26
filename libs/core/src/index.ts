// @resumegraph/core — framework-free domain layer (zod only).

// The resume, the template catalog, the presentation overlay, collections, the
// entry library and the export contract: published as `@resumekit/schema` so the
// resume builder can be used outside this product, and re-exported unchanged.
export * from '@resumekit/schema';

export * from './lib/core.js';

// Domain schemas + inferred types (single source of truth).
export * from './lib/job.js';
export * from './lib/gap.js';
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
export * from './lib/get-started.js';

// The tailored resume's match, derived from a finished run (no LLM call).
export * from './lib/match-score.js';

// A pasted job posting, rendered as readable prose and marked with the run's
// own findings (pure, no LLM call).
export * from './lib/job-posting.js';

// Plain-text serialization of a resume (one definition; server and client).
export * from './lib/resume-text.js';

// The candidate's accumulated career record — NOT the account profile.
export * from './lib/career-profile.js';

// Folding a resume into that record: the plan, its validation, its application.
export * from './lib/merge.js';

// Where an answered experience happened — the role the candidate named.
export * from './lib/attribution.js';
export * from './lib/extension.js';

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
export * from './lib/unlimited-claims.js';
// The brand watermark on files for accounts without `template_export` (#169).
export * from './lib/watermark.js';

// Parsing an untrusted "buy this one" request into a catalog selection.
export * from './lib/checkout-intent.js';

// Purchase records (no payment instrument data — see the schema's note).
export * from './lib/purchase.js';

// The referral program: codes, the discount, commissions, the overview (#160).
export * from './lib/referral.js';
// One-use coupons for a complimentary plan (#164).
export * from './lib/coupon.js';
// Browsers validate without `new Function`, so a strict CSP stays quiet.

// Resume/job intake contract.
export * from './lib/intake.js';

// Guests: limits and contracts for working before sign-up (#117).
export * from './lib/guest.js';

// Job applications the candidate tracks, their stages and activity (#122).
export * from './lib/application.js';
export * from './lib/applications-contract.js';

// Interview rounds, the schedule and calendar files (#126).
export * from './lib/time-zone.js';
export * from './lib/interview-round.js';
export * from './lib/ics.js';

// The owner's Google calendar, kept in step with the schedule (#177).
export * from './lib/google-calendar.js';

// Reminders, suggested next steps and Up next (#127).
export * from './lib/reminder.js';
export * from './lib/suggestions.js';

// Job-search insights, derived from the tracker (#128).
export * from './lib/insights.js';

// Ports (interfaces implemented by adapters).
// Skills assessments: topics from the career profile, scores, never answers (#146).
export * from './lib/assessment.js';

export * from './lib/ports/index.js';

// The subscription lifecycle and the one availability rule (meter + UI).
export * from './lib/billing/lifecycle.js';
export * from './lib/billing/availability.js';

// Failed processes, audited for retry (process-failure-audit, #96).
export * from './lib/failure.js';

// What is kept, for how long, and why; account deletion and the data export (#28).
export * from './lib/retention.js';
export * from './lib/account-deletion.js';

// A run's resume as its owner sees it, finished entries only.
export * from './lib/finished-resume.js';

// Moving a candidate's edits onto a rewritten resume.
export * from './lib/carry-edits.js';

// What a resume written from the career record keeps of it.
export * from './lib/from-record.js';

// Translating a resume, and keeping every language as a version (#100).
export * from './lib/translation.js';

// Sharing a resume as a link (#142).
export * from './lib/photo.js';
export * from './lib/sharing.js';
