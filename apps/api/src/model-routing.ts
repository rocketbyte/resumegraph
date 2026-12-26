import type { ModelRouting } from '@resumegraph/agents';

/**
 * The model each step runs on (concrete ids resolved here, not in the graph).
 *
 * Chosen from measurement, not habit — see `llm-cost-optimization`. Output
 * tokens are ~71% of a run's cost, so the tier per node dominates the bill:
 * `job_analyst` does mechanical extraction and runs on the cheapest tier,
 * `gap_analyst` makes the strong/partial/none judgement, and `writer` produces
 * the largest output. The benchmark measures these, never the environment's.
 */
export const PRODUCT_ROUTING = {
  writerModel: 'claude-sonnet-5',
  analystModel: 'claude-sonnet-5',
  extractorModel: 'claude-haiku-4-5',
  // Translation is transcription into another language: the cheapest tier.
  translatorModel: 'claude-haiku-4-5',
} as const satisfies ModelRouting;

/** The same, with every tier overridable per environment. */
export function routingFromEnv(): ModelRouting {
  return {
    writerModel:
      process.env['CVGS_WRITER_MODEL'] ?? PRODUCT_ROUTING.writerModel,
    analystModel:
      process.env['CVGS_ANALYST_MODEL'] ?? PRODUCT_ROUTING.analystModel,
    extractorModel:
      process.env['CVGS_EXTRACTOR_MODEL'] ?? PRODUCT_ROUTING.extractorModel,
    translatorModel:
      process.env['CVGS_TRANSLATOR_MODEL'] ?? PRODUCT_ROUTING.translatorModel,
  };
}
