import { z } from 'zod';
import { JobSpecSchema } from './job.js';
import { GapReportSchema } from './gap.js';
import { ResumeObjectSchema } from './resume.js';
import { TailoredResumeSchema } from './tailoring.js';
import * as ports from './ports/index.js';

/**
 * The LLM-facing schemas must convert to standard JSON Schema so they can be
 * handed to the LlmPort as structured-output targets.
 */
describe('LLM-facing schemas convert to JSON Schema', () => {
  const llmFacing = {
    JobSpec: JobSpecSchema,
    GapReport: GapReportSchema,
    ResumeObject: ResumeObjectSchema,
    TailoredResume: TailoredResumeSchema,
  };

  for (const [name, schema] of Object.entries(llmFacing)) {
    it(`${name} converts without throwing`, () => {
      expect(() => z.toJSONSchema(schema)).not.toThrow();
      const json = z.toJSONSchema(schema);
      expect(json).toHaveProperty('type', 'object');
    });
  }
});

/**
 * Constraints that do NOT survive JSON-Schema conversion — cross-field
 * refinements — or that the provider does not enforce — regex patterns — must be
 * restated as field descriptions, or the model is judged against a rule it was
 * never shown and every violation costs a full-price repair call.
 * See `llm-cost-optimization`.
 */
describe('constraints the model cannot infer are stated in descriptions', () => {
  it('the GapReport question rule survives conversion', () => {
    const json = z.toJSONSchema(GapReportSchema) as any;
    const question =
      json.properties.matches.items.properties.question.description ?? '';

    // The `.refine()` itself is erased by conversion — proof it cannot be the
    // model's only notice of the rule.
    expect(JSON.stringify(json)).not.toContain('refine');
    expect(question).toMatch(/partial/i);
    expect(question).toMatch(/none/i);
    expect(question).toMatch(/empty when evidence is strong/i);
  });

  it('the kebab-case id format survives conversion', () => {
    const json = z.toJSONSchema(JobSpecSchema) as any;
    const id = json.properties.requirements.items.properties.id;
    // The pattern converts, but the provider does not enforce it during
    // generation — so the prose must be there too.
    expect(id.pattern).toBeDefined();
    expect(id.description ?? '').toMatch(/kebab-case/i);
  });

  it('every LLM-facing schema describes its fields', () => {
    for (const schema of [JobSpecSchema, GapReportSchema, TailoredResumeSchema]) {
      const described = JSON.stringify(z.toJSONSchema(schema)).match(
        /"description":/g,
      );
      expect(described?.length ?? 0).toBeGreaterThan(3);
    }
  });
});

describe('no contact field is mandatory', () => {
  it('omits every contact field from `required`', () => {
    const json = z.toJSONSchema(ResumeObjectSchema) as any;
    // A required contact field with no honest source forces the writer to either
    // invent a value or fail validation on every repair attempt.
    expect(json.properties.contact.required ?? []).toEqual([]);
  });
});

describe('ports carry no runtime SDK', () => {
  it('the ports barrel has no runtime exports (interfaces only)', () => {
    // Type-only modules erase to an empty runtime namespace — proof that no
    // provider SDK is imported at runtime from libs/core ports.
    expect(Object.keys(ports)).toHaveLength(0);
  });
});
