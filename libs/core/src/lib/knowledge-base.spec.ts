import {
  KNOWLEDGE_BASE,
  KnowledgeBaseSchema,
  RuleSchema,
  RESUME_KB_DIMENSIONS,
  missingDimensions,
} from './knowledge-base.js';
import { buildGuide, rulesByDimension } from './build-guide.js';
import { GUIDE } from './guide.js';
import { BULLET_BUDGET } from './resume-quality.js';

describe('resume knowledge base', () => {
  it('validates as structured data with a version and rules', () => {
    const parsed = KnowledgeBaseSchema.parse(KNOWLEDGE_BASE);
    expect(parsed.version).toBe('2026.2');
    expect(parsed.rules.length).toBeGreaterThan(0);
  });

  it('documents every rule (unique id, dimension, statement, rationale)', () => {
    const ids = new Set<string>();
    for (const r of KNOWLEDGE_BASE.rules) {
      expect(r.statement.length).toBeGreaterThan(0);
      expect(r.rationale.length).toBeGreaterThan(0);
      expect(ids.has(r.id)).toBe(false);
      ids.add(r.id);
    }
  });

  it('covers all seven dimensions', () => {
    expect(missingDimensions(KNOWLEDGE_BASE.rules)).toEqual([]);
    for (const d of RESUME_KB_DIMENSIONS) {
      expect(rulesByDimension(d).length).toBeGreaterThan(0);
    }
  });

  it('rejects a rule with an unknown dimension', () => {
    const res = RuleSchema.safeParse({
      id: 'x',
      dimension: 'made-up',
      statement: 's',
      rationale: 'r',
    });
    expect(res.success).toBe(false);
  });

  it('encodes the keyword and grounding rules', () => {
    const sk = rulesByDimension('skills-keywords')
      .map((r) => r.statement.toLowerCase())
      .join(' ');
    expect(sk).toContain('verbatim');
    expect(sk).toContain('expansion');
    expect(sk).toContain('stuff'); // no keyword stuffing
    expect(sk).toContain('never invent'); // grounding
  });

  it('states the temporal and format conventions', () => {
    const dtv = rulesByDimension('dates-tense-voice')
      .map((r) => r.statement.toLowerCase())
      .join(' ');
    const fmt = rulesByDimension('format-ats')
      .map((r) => r.statement.toLowerCase())
      .join(' ');
    expect(dtv).toContain('reverse chronological');
    expect(dtv).toContain('yyyy-mm');
    expect(dtv).toContain('present');
    expect(dtv).toContain('past tense');
    expect(dtv).toContain('first-person');
    expect(fmt).toContain('single column');
    expect(fmt).toContain('no tables');
  });
});

describe('GUIDE is derived from the knowledge base', () => {
  it('equals buildGuide applied to the canonical base', () => {
    expect(GUIDE).toBe(buildGuide(KNOWLEDGE_BASE));
  });

  it('represents every rule id in the digest', () => {
    for (const rule of KNOWLEDGE_BASE.rules) {
      expect(GUIDE).toContain(`[${rule.id}]`);
    }
  });

  it('rulesByDimension returns typed rules without parsing GUIDE', () => {
    const rules = rulesByDimension('skills-keywords');
    expect(rules.every((r) => r.dimension === 'skills-keywords')).toBe(true);
  });
});

describe('guide slices', () => {
  it('renders only the dimensions asked for', () => {
    const slice = buildGuide(KNOWLEDGE_BASE, ['skills-keywords']);
    for (const rule of KNOWLEDGE_BASE.rules) {
      const inSlice = slice.includes(`[${rule.id}]`);
      expect(inSlice).toBe(rule.dimension === 'skills-keywords');
    }
  });

  it('states the bullet budget the code enforces', () => {
    const rule = KNOWLEDGE_BASE.rules.find((r) => r.id === 'bullet-budget');
    expect(rule?.statement).toContain(
      `${BULLET_BUDGET.mostRecent} for the current`,
    );
    expect(rule?.statement).toContain(`${BULLET_BUDGET.older} for roles`);
  });
});
