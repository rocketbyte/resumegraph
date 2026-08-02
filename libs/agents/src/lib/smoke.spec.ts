import { createPipeline } from './graph.js';
import type { LlmPort } from '@cvgs/core';
import type { ModelRouting } from './routing.js';

/**
 * Behavioral-parity smoke test. GATED behind a real key + an adapter module, so
 * it never runs in the offline test graph. Enable by pointing
 * `CVGS_SMOKE_LLM_MODULE` at a module exporting `createLlmPort(): LlmPort` (the
 * Anthropic adapter from `runs-api`) with `ANTHROPIC_API_KEY` set.
 *
 * It asserts the grounding invariants the prototype guarantees: no invented
 * employer, and unprovable must-haves reported in `still_missing`.
 */
const enabled = Boolean(
  process.env['CVGS_SMOKE_LLM_MODULE'] && process.env['ANTHROPIC_API_KEY'],
);

const SAMPLE_RESUME = `Jordan Reyes — Backend Engineer
Experience:
- Backend Engineer, Northwind Logistics (2021-02 to Present): Built Go services
  handling 4k req/s; cut p99 latency 38%. Ran the on-call rotation.
- Software Engineer, Bluetree Apps (2018-06 to 2021-01): Shipped a Node.js API and
  a Postgres data model for a 200k-user marketplace.
Skills: Go, Node.js, PostgreSQL, Docker, REST`;

const SAMPLE_JOB = `Senior Platform Engineer.
Requirements: production Kubernetes; Terraform IaC; Go; on-call ownership;
observability (Prometheus/Grafana). Kubernetes and Terraform are hard requirements.`;

(enabled ? describe : describe.skip)(
  'behavioral parity smoke (real LLM, gated)',
  () => {
    it('grounds the rewrite and reports unprovable must-haves', async () => {
      const mod: { createLlmPort: () => LlmPort } = await import(
        process.env['CVGS_SMOKE_LLM_MODULE'] as string
      );
      const routing: ModelRouting = {
        writerModel: process.env['CVGS_WRITER_MODEL'] ?? 'claude-sonnet-5',
        analystModel: process.env['CVGS_ANALYST_MODEL'] ?? 'claude-sonnet-5',
        extractorModel:
          process.env['CVGS_EXTRACTOR_MODEL'] ?? 'claude-haiku-4-5',
      };
      const pipeline = createPipeline({ llm: mod.createLlmPort(), routing });

      const { tailored } = await pipeline.run(SAMPLE_RESUME, SAMPLE_JOB, []);

      // No invented employer: every company must appear in the source resume.
      const resumeLower = SAMPLE_RESUME.toLowerCase();
      for (const exp of tailored.resume_object.experience) {
        expect(resumeLower).toContain(exp.company.toLowerCase());
      }
      // Kubernetes/Terraform are unprovable from the resume and unanswered.
      expect(tailored.still_missing.length).toBeGreaterThan(0);
    }, 120_000);
  },
);
