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

describe('ports carry no runtime SDK', () => {
  it('the ports barrel has no runtime exports (interfaces only)', () => {
    // Type-only modules erase to an empty runtime namespace — proof that no
    // provider SDK is imported at runtime from libs/core ports.
    expect(Object.keys(ports)).toHaveLength(0);
  });
});
