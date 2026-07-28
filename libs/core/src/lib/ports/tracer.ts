/**
 * Attribute values recordable against a unit of work.
 *
 * Scalars ONLY, and deliberately so. This is the interface through which the
 * pipeline reports on work performed over a resume, a job posting, and a
 * candidate's interview answers — all of them dense personal data. A type that
 * admitted objects or arrays would admit a whole state snapshot, and "remember
 * not to pass the state" is not a boundary. Implementations bound the length of
 * string values on top of this (see `Tracer`), so the pipe is too narrow to fit
 * a document through even by mistake.
 */
export type SpanAttributeValue = string | number | boolean;
export interface SpanAttributes {
  [key: string]: SpanAttributeValue | undefined;
}

/** A unit of work in progress; attributes may be added as they become known. */
export interface SpanHandle {
  setAttributes(attributes: SpanAttributes): void;
}

/**
 * Reports the boundaries of a unit of work — framework-free, so domain and
 * pipeline code can be observable without importing an observability SDK.
 *
 * `libs/agents` reports its LangGraph node boundaries through this, and
 * `apps/api` supplies the implementation from its composition root. That is the
 * whole reason the interface exists: the graph is the only layer that knows
 * where a node starts and ends, and it is a layer that must not know Sentry
 * exists.
 *
 * Two invariants every implementation must hold:
 *
 * - **Transparent.** `span` returns exactly what `fn` resolved to and rejects
 *   with exactly what `fn` threw. Observing work must never change it.
 * - **Bounded.** String attribute values are truncated to a small cap before
 *   being recorded, so free text cannot be transmitted as an attribute.
 */
export interface Tracer {
  span<T>(
    name: string,
    attributes: SpanAttributes,
    fn: (span: SpanHandle) => Promise<T>,
  ): Promise<T>;
}

const noopHandle: SpanHandle = { setAttributes: () => undefined };

/**
 * The default: records nothing, costs one function call, changes nothing.
 *
 * Every consumer defaults to this, so tests, local runs, and any deployment
 * without a tracing destination configured exercise the same code path as
 * production minus the recording — rather than a second, untested one.
 */
export const noopTracer: Tracer = {
  span: (_name, _attributes, fn) => fn(noopHandle),
};

/** The cap implementations apply to string attribute values. */
export const SPAN_ATTRIBUTE_MAX_LENGTH = 200;
