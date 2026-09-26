/**
 * Per-node model routing. `libs/agents` never embeds concrete model ids — the
 * caller (`runs-api`) resolves these tier ids per environment and injects them.
 *
 * Three tiers, because the three nodes are not the same kind of work:
 *
 * - `extractorModel` (`job_analyst`) — mechanical extraction from a posting.
 *   Little judgment; the cheapest tier that produces clean structure is enough.
 * - `analystModel` (`gap_analyst`) — judgment: is this evidence `strong`, and
 *   what should we ask the candidate? Mid tier.
 * - `writerModel` (`writer`) — the rewrite, and the largest output in the run.
 *
 * Splitting `job_analyst` off the analyst tier is a cost decision made from
 * measurement (`llm-cost-optimization`): output tokens are ~71% of a run, so
 * tier choice per node moves the bill far more than any prompt trimming can.
 */
export interface ModelRouting {
  /** model id for the `writer` node */
  writerModel: string;
  /** model id for the `gap_analyst` node (judgment-heavy audit) */
  analystModel: string;
  /** model id for the `job_analyst` node (structured extraction) */
  extractorModel: string;
  /** Resume translation (#100). Absent: the extractor tier. */
  translatorModel?: string;
}
