import { CORE_PACKAGE } from '@cvgs/core';

/**
 * `@cvgs/agents` — the LangGraph.js tailoring pipeline (added by `agent-pipeline`).
 *
 * At bootstrap this only proves the allowed dependency edge: agents MAY import
 * `@cvgs/core` (and nothing else internal). The `agent-pipeline` change replaces
 * this with the real graph (job_analyst -> gap_analyst -> writer).
 */
export const AGENTS_DEPENDS_ON = CORE_PACKAGE;
