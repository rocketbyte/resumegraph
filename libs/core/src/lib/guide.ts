import { buildGuide } from './build-guide.js';
import { KNOWLEDGE_BASE } from './knowledge-base.js';

/**
 * `GUIDE` — the 2026 recruiter/ATS output standard injected into every agent.
 *
 * It is RENDERED from the canonical `resume-knowledge-base` (not authored
 * independently), so the injected prompt guidance and the structured rules share
 * one content authority and cannot diverge. To change the guidance, edit the
 * knowledge base (`knowledge-base.ts`), not this string.
 */
export const GUIDE = buildGuide(KNOWLEDGE_BASE);
