import { documentTitle, type RunSummary, type RunView } from '@cvgs/core';

/**
 * A document's date, in the reader's own locale.
 *
 * `libs/core` does no formatting — it is framework-free and knows nothing about
 * who is reading — so the locale is decided here, once, where the browser can
 * answer for it. A date formatted on the server would freeze one machine's
 * locale and timezone into the candidate's stored data.
 */
export function documentDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * What to call a document, for every surface in this app that asks.
 *
 * The library card, the library's search, the cover-letter picker and the
 * editor's header all need the answer, and before there was one place to get it
 * each derived its own — which is how a résumé started from a blank page came
 * to be announced as "Tailored resume". `documentTitle` in `libs/core` makes the
 * decision; this supplies the date formatter it refuses to own.
 */
export function titleOf(
  run: Pick<RunSummary, 'name' | 'target_role' | 'origin' | 'created_at'>,
): string {
  return documentTitle(run, documentDate);
}

/**
 * The same, for the single-run view, which carries its role inside `job` rather
 * than flattened onto the top level the way a listing does.
 */
export function titleOfView(run: RunView): string {
  return titleOf({
    name: run.name,
    target_role: run.job?.title,
    origin: run.origin,
    /* `updated_at` only as a last resort, for a server that predates
       `created_at` on this projection. It is the wrong date — it moves every
       time the document is edited — so it is the fallback, never the source. */
    created_at: run.created_at ?? run.updated_at ?? '',
  });
}
