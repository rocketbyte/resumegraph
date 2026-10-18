import type { SpanAttributes, Tracer } from '@resumegraph/core';

export interface RecordedSpan {
  name: string;
  attributes: SpanAttributes;
  /** true once the wrapped work resolved or rejected */
  ended: boolean;
  error?: unknown;
}

/**
 * A `Tracer` that records instead of transmitting, for asserting what the
 * pipeline reports — and, as importantly, what it does NOT report. The PII
 * boundary is only testable if the attributes are inspectable.
 */
export class RecordingTracer implements Tracer {
  readonly spans: RecordedSpan[] = [];

  async span<T>(
    name: string,
    attributes: SpanAttributes,
    fn: (span: { setAttributes(a: SpanAttributes): void }) => Promise<T>,
  ): Promise<T> {
    const recorded: RecordedSpan = {
      name,
      attributes: { ...attributes },
      ended: false,
    };
    this.spans.push(recorded);
    try {
      const out = await fn({
        setAttributes: (a) => Object.assign(recorded.attributes, a),
      });
      recorded.ended = true;
      return out;
    } catch (err) {
      recorded.ended = true;
      recorded.error = err;
      throw err;
    }
  }

  /** Every attribute value recorded across every span, as strings. */
  allValues(): string[] {
    return this.spans.flatMap((s) =>
      Object.values(s.attributes).map((v) => String(v)),
    );
  }
}
