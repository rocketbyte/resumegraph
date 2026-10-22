import { z } from 'zod';
import { JobSpecSchema } from './job.js';
import { GapReportSchema } from './gap.js';
import { ResumeObjectSchema } from '@resumekit/schema';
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
    for (const schema of [
      JobSpecSchema,
      GapReportSchema,
      TailoredResumeSchema,
    ]) {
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
  /**
   * Every port is an interface and erases at runtime, with these deliberate
   * exceptions: the `Tracer` port's inert default and the bound implementations
   * apply to attribute values. Both are plain values with no imports behind
   * them — a default that makes the port safe to leave unwired is worth more
   * than the tidiness of an empty namespace.
   *
   * The list is exhaustive on purpose. It was previously asserted as "zero
   * exports", which was a proxy for the real invariant while every port happened
   * to be type-only; naming the exceptions keeps the guard sharp, so adding a
   * runtime export to this barrel stays a deliberate edit rather than a silent
   * one.
   */
  const ALLOWED_RUNTIME_EXPORTS = ['noopTracer', 'SPAN_ATTRIBUTE_MAX_LENGTH'];

  it('the ports barrel exports interfaces and nothing but inert defaults', () => {
    expect(Object.keys(ports).sort()).toEqual(
      [...ALLOWED_RUNTIME_EXPORTS].sort(),
    );
  });

  it('no allowed export drags in an SDK', () => {
    // A provider SDK arrives as a class, a constructor, or an object graph. The
    // exceptions above are a plain object of functions and a number.
    for (const value of Object.values(ports)) {
      expect(['object', 'number']).toContain(typeof value);
    }
  });
});
