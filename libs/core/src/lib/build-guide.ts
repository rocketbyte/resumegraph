import {
  KNOWLEDGE_BASE,
  RESUME_KB_DIMENSIONS,
  type Dimension,
  type KnowledgeBase,
  type Rule,
} from './knowledge-base.js';

const DIMENSION_TITLES: Record<Dimension, string> = {
  'content-sections': 'Content & sections',
  'format-ats': 'Format & ATS safety',
  'dates-tense-voice': 'Dates, tense & voice',
  'length-language': 'Length & language',
  'skills-keywords': 'Skills & keywords',
  'impact-quantification': 'Impact & quantification',
  'recruiter-attractiveness': 'Recruiter attractiveness',
};

/** The rules for a single dimension (defaults to the canonical knowledge base). */
export function rulesByDimension(
  dimension: Dimension,
  kb: KnowledgeBase = KNOWLEDGE_BASE,
): Rule[] {
  return kb.rules.filter((r) => r.dimension === dimension);
}

/**
 * Render the injected prompt digest from the structured rules. Every rule id is
 * represented (prefixed as `[id]`) so the digest and the structured data cannot
 * diverge — this is the single content authority for `GUIDE`.
 */
export function buildGuide(kb: KnowledgeBase = KNOWLEDGE_BASE): string {
  const header = `2026 resume standards (knowledge base v${kb.version}). Apply every rule:`;
  const sections = RESUME_KB_DIMENSIONS.filter(
    (d) => rulesByDimension(d, kb).length > 0,
  ).map((d) => {
    const lines = rulesByDimension(d, kb).map(
      (r) => `- [${r.id}] ${r.statement}`,
    );
    return `${DIMENSION_TITLES[d]}:\n${lines.join('\n')}`;
  });
  return [header, ...sections].join('\n\n');
}
