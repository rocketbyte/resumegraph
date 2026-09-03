import { createHash } from 'node:crypto';
import type {
  DocumentRenderer,
  RenderDocumentRequest,
  RenderedDocument,
} from '@cvgs/core';
import {
  buildExportDocument,
  EXPORT_READY_EXPRESSION,
  type ExportAssets,
} from '../export/document.js';

/**
 * The renderer: a private Cloud Run service running stock Gotenberg.
 *
 * ## Why a stock service rather than a browser we drive
 *
 * Everything hard about running Chromium in production is operational, not
 * product — shared-memory sizing, reaping forked helpers, recycling a leaking
 * process, proving the *browser* is alive rather than the process around it,
 * shedding load instead of queueing into a timeout. None of that is a résumé
 * problem, and writing it here would mean owning a class of bug that returns no
 * product value. Gotenberg is that code, already written and widely run.
 *
 * This adapter is therefore the whole of our browser handling: build a
 * self-contained document, post it, hand back bytes.
 */

/** How long the renderer may spend on one document before it is abandoned. */
const RENDER_TIMEOUT_MS = Number(
  process.env['CVGS_RENDER_TIMEOUT_MS'] ?? 25_000,
);

/**
 * The timeout the SERVICE applies, always shorter than ours.
 *
 * The ladder matters more than either number. If the renderer's own limit were
 * the longer one, our request would give up first and leave an instance printing
 * a document nobody is waiting for — at concurrency 1, that instance is out of
 * service until it finishes. Shorter here means the service always fails first,
 * reports why, and is immediately ready for the next document.
 */
const SERVICE_TIMEOUT_S = Math.max(5, Math.floor(RENDER_TIMEOUT_MS / 1000) - 5);

export interface GotenbergConfig {
  /** The service's base URL. Non-secret runtime configuration. */
  url: string;
  /**
   * The pinned image digest, folded into `renderer_version`.
   *
   * Without it a cached artifact could outlive the engine that produced it: a
   * new Chromium lays the same document out slightly differently, and every
   * stored PDF would silently be from the old one. With it, changing the engine
   * changes the key.
   */
  imageDigest: string;
}

/** Configuration, or absent — which the composition root reports as "no export". */
export function readGotenbergConfig(): GotenbergConfig | undefined {
  const url = (process.env['CVGS_RENDER_URL'] ?? '').replace(/\/$/, '');
  if (!url) return undefined;
  return {
    url,
    imageDigest: process.env['CVGS_RENDER_IMAGE_DIGEST'] ?? 'unpinned',
  };
}

/**
 * A Google-signed identity token for the render service.
 *
 * The service admits only authorized principals, so this is what makes the call
 * possible at all. In the deployed function it comes from the METADATA SERVER —
 * which exists only inside Google compute, so there is no credential in the
 * image, in the environment, or in this repository.
 *
 * Locally there is no metadata server, and there are two honest cases:
 *
 *  - **A renderer on localhost** needs no token at all. The fetch below fails,
 *    nothing is attached, and the container answers — which is correct, because
 *    a container on your own machine is not protected by IAM.
 *  - **The DEPLOYED renderer** does need one, and the developer already has an
 *    identity: their `gcloud` login. `CVGS_RENDER_IDENTITY` opts into using it,
 *    so pointing a local API at the real renderer works without a service
 *    account key ever existing on the machine.
 *
 * The `gcloud` path is reachable only when the metadata server is absent, so it
 * cannot run in production — there, metadata always answers first.
 */
async function identityToken(audience: string): Promise<string | undefined> {
  const metadata =
    'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity';
  try {
    const res = await fetch(
      `${metadata}?audience=${encodeURIComponent(audience)}`,
      {
        headers: { 'Metadata-Flavor': 'Google' },
        signal: AbortSignal.timeout(3000),
      },
    );
    if (res.ok) return await res.text();
  } catch {
    // No metadata server: not on Google compute. Fall through.
  }

  if (process.env['CVGS_RENDER_IDENTITY'] !== 'gcloud') return undefined;

  /*
   * The developer's own `gcloud` identity, read by running the CLI they are
   * already logged into. Deliberately NOT a token pasted into the environment:
   * an identity token lives about an hour, so a copied one is a value that
   * works when you set it up and fails silently an hour later.
   */
  try {
    const { execFile } = await import('node:child_process');
    const { promisify } = await import('node:util');
    const { stdout } = await promisify(execFile)(
      'gcloud',
      ['auth', 'print-identity-token'],
      { timeout: 10_000 },
    );
    return stdout.trim() || undefined;
  } catch {
    console.error(
      '[export] CVGS_RENDER_IDENTITY=gcloud but `gcloud auth ' +
        'print-identity-token` failed. Run `gcloud auth login` first.',
    );
    return undefined;
  }
}

/**
 * What produced a given set of bytes.
 *
 * The bundle's content hash rather than a version someone remembers to bump: a
 * template edit, a stylesheet change and a font swap all change the bundle, and
 * all three must invalidate the cache. A hand-maintained number would be correct
 * only for as long as everyone remembered it.
 */
function rendererVersion(assets: ExportAssets, digest: string): string {
  const bundle = createHash('sha256')
    .update(assets.js)
    .update(assets.css)
    .digest('hex')
    .slice(0, 16);
  return `b${bundle}.e${digest.replace(/^sha256:/, '').slice(0, 16)}`;
}

/**
 * The port, plus the version this renderer stamps on what it produces.
 *
 * The version is exposed alongside rather than only inside a result because the
 * CACHE needs it before any render happens: deciding whether a stored artifact
 * is still current must not require producing a new one.
 */
export type VersionedDocumentRenderer = DocumentRenderer & {
  readonly version: string;
};

export function createGotenbergRenderer(
  config: GotenbergConfig,
  assets: ExportAssets,
): VersionedDocumentRenderer {
  const version = rendererVersion(assets, config.imageDigest);

  return {
    version,
    async render(request: RenderDocumentRequest): Promise<RenderedDocument> {
      const html = buildExportDocument(
        { resume: request.resume, presentation: request.presentation },
        assets,
      );

      const form = new FormData();
      /*
       * Gotenberg requires the main document to be named `index.html`, and every
       * file in one flat directory. There is only ever this one file: the
       * stylesheets, the fonts and the bundle are already inside it.
       */
      form.append(
        'files',
        new Blob([html], { type: 'text/html' }),
        'index.html',
      );
      // The page size comes from the document's own `@page`, so the two cannot
      // disagree about what Letter means.
      form.append('preferCssPageSize', 'true');
      form.append('printBackground', 'true');
      // The structured text layer an ATS reads.
      form.append('generateTaggedPdf', 'true');
      /*
       * Print, not screen. The document's own `@media print` rules hide the
       * editor's sheet decoration and page numbers, so this is what keeps the
       * canvas out of the file.
       */
      form.append('emulatedMediaType', 'print');
      /*
       * A template that throws must FAIL, not print.
       *
       * Without this a broken document renders as a blank or half-drawn page and
       * is delivered to the candidate as their résumé. Turning a script error
       * into a failed request is the difference between an export that is
       * occasionally wrong and one that is occasionally unavailable — and only
       * one of those can be recovered by trying again.
       */
      form.append('failOnConsoleExceptions', 'true');
      // Print when the document says it has settled — not after a guessed delay.
      form.append('waitForExpression', EXPORT_READY_EXPRESSION);

      const url = `${config.url}/forms/chromium/convert/html`;
      const token = await identityToken(config.url);

      const res = await fetch(url, {
        method: 'POST',
        body: form,
        headers: {
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          'Gotenberg-Output-Filename': 'resume',
          // The service gives up before we do. See SERVICE_TIMEOUT_S.
          'Gotenberg-Request-Timeout': String(SERVICE_TIMEOUT_S),
        },
        signal: AbortSignal.timeout(RENDER_TIMEOUT_MS),
      });

      if (!res.ok) {
        /*
         * The status and nothing else. Gotenberg's error body can quote the
         * document that failed, and the document is the candidate's résumé — so
         * it must not reach a log, a span or an error report.
         */
        throw new Error(`render failed: ${res.status}`);
      }

      return {
        pdf: new Uint8Array(await res.arrayBuffer()),
        renderer_version: version,
      };
    },
  };
}
