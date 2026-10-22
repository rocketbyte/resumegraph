/**
 * `@resumegraph/core` — the framework-free domain layer (zod only).
 *
 * This barrel is intentionally minimal at bootstrap. Later changes populate it:
 *   - `domain-core` adds the Zod schemas (JobSpec, GapReport, ResumeObject,
 *     TailoredResume) and the domain ports.
 *   - `resume-knowledge-base` adds the versioned knowledge base and the derived
 *     `GUIDE` digest.
 *
 * It must never import another internal project (enforced by module boundaries).
 */
export const CORE_PACKAGE = '@resumegraph/core' as const;
