/**
 * Per-node model routing. `libs/agents` never embeds concrete model ids — the
 * caller (`runs-api`) resolves these tier ids per environment and injects them.
 * The writer tier is quality-sensitive (rewrite); the analyst tier does the
 * structured extraction.
 */
export interface ModelRouting {
  /** model id for the `writer` node (e.g. Opus) */
  writerModel: string;
  /** model id for `job_analyst` and `gap_analyst` (e.g. Sonnet) */
  analystModel: string;
}
