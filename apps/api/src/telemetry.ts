import * as Sentry from '@sentry/hono/node';
import {
  SPAN_ATTRIBUTE_MAX_LENGTH,
  type SpanAttributes,
  type Tracer,
} from '@resumegraph/core';

/**
 * Observability wiring for `apps/api`, applied at the composition root.
 *
 * The point of this file is what is NOT in it: no adapter imports Sentry, no
 * port gains a method, and `libs/core` / `libs/agents` never learn that Sentry
 * exists. Instrumentation is a decorator wrapped around a dependency at the one
 * place the dependency is already being chosen.
 */

/** Attribute values Sentry accepts, after our own narrowing. */
type Attrs = Record<string, string | number | boolean>;

/**
 * Bound what can be recorded.
 *
 * The `Tracer` port already restricts values to scalars; this truncates strings
 * on top of that. Together they make the attribute channel too narrow to fit a
 * resume through, which matters more than it sounds: an attribute is the one
 * part of a span an author controls freely, and "remember not to pass the
 * document" is not a boundary.
 */
function bounded(attributes: SpanAttributes): Attrs {
  const out: Attrs = {};
  for (const [key, value] of Object.entries(attributes)) {
    if (value === undefined) continue;
    out[key] =
      typeof value === 'string'
        ? value.slice(0, SPAN_ATTRIBUTE_MAX_LENGTH)
        : value;
  }
  return out;
}

/**
 * The `Tracer` the pipeline reports its LangGraph node boundaries through.
 *
 * Nesting is implicit: the SDK keeps the active span in `AsyncLocalStorage`, so
 * a span started deep inside `libs/agents` attaches to the request span without
 * either layer knowing about the other. When Sentry is not initialized,
 * `startSpan` still invokes the callback, so this stays transparent.
 */
export const sentryTracer: Tracer = {
  span: (name, attributes, fn) =>
    Sentry.startSpan(
      { name, op: 'gen_ai.invoke_agent', attributes: bounded(attributes) },
      (span) =>
        fn({
          setAttributes: (a) => span.setAttributes(bounded(a)),
        }),
    ),
};

/** Methods a store may expose that are reads returning a collection. */
function resultCount(value: unknown): number | undefined {
  return Array.isArray(value) ? value.length : undefined;
}

/**
 * Wrap every method of a port object in a database span, returning the same
 * interface.
 *
 * Generic over the port rather than written per adapter, so one function
 * instruments `RunStore`, `CoverLetterStore`, `ProfileStore`, `ResumeFileStore`
 * and the `UsageMeter` — including the metering reservation, the one storage
 * operation whose latency directly gates a billable call.
 *
 * Sentry's own `firebaseIntegration` does not cover this: it patches
 * `@firebase/firestore`, the browser SDK's modular API. The server talks to
 * `@google-cloud/firestore` through `firebase-admin` and is untouched by it.
 *
 * The wrapper is transparent by construction — it returns what the method
 * returned and re-raises what it threw, adding no failure mode of its own.
 * Observability must never be the reason a request fails.
 */
export function traceStore<T extends object>(collection: string, port: T): T {
  const wrapped: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(port)) {
    if (typeof value !== 'function') {
      wrapped[name] = value;
      continue;
    }
    wrapped[name] = (...args: unknown[]) =>
      Sentry.startSpan(
        {
          name: `firestore ${collection}.${name}`,
          op: 'db.query',
          attributes: {
            'db.system': 'firestore',
            'db.collection.name': collection,
            'db.operation.name': name,
          },
        },
        async (span) => {
          const out = await (value as (...a: unknown[]) => unknown).apply(
            port,
            args,
          );
          const count = resultCount(out);
          if (count !== undefined)
            span.setAttribute('cvgs.result_count', count);
          return out;
        },
      );
  }
  return wrapped as T;
}

/**
 * Attach the account to the current scope.
 *
 * The uid and nothing else. It is pseudonymous, it is already the key every
 * store is scoped by, and "which account is this failing for" is the question
 * that actually arrives. An email or a name would answer no further question and
 * would put a person's identity in a third-party system.
 */
export function setOwner(uid: string): void {
  Sentry.setUser({ id: uid });
}

export { Sentry };
