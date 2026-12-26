import type { DraftEvent } from '@resumegraph/agents';
import type { SSEStreamingApi } from 'hono/streaming';

/**
 * Tell a client watching a document being written what was just generated, or
 * that the draft it has was rejected and the next text starts over.
 */
export function sendDraft(
  stream: SSEStreamingApi,
  event: DraftEvent,
): Promise<void> {
  return stream.writeSSE(
    event.type === 'delta'
      ? { event: 'delta', data: event.text }
      : { event: 'restart', data: '' },
  );
}
