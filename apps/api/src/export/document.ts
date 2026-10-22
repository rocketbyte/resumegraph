import {
  EXPORT_PAGES_GLOBAL,
  EXPORT_PAYLOAD_GLOBAL,
  EXPORT_STATE_GLOBAL,
  isLetterPayload,
  type ExportPayload,
} from '@resumegraph/core';

/**
 * The document bundle: the same components, stylesheets, geometry and paginator
 * the editor draws with, built to run standalone in the renderer's browser.
 *
 * A bundle rather than server-rendered markup because pagination is a
 * measurement of real layout — see `src/export/entry.tsx` in `@resumekit/react`
 * for why that cannot leave a browser.
 *
 * Held as strings rather than paths so this module is pure — a test builds a
 * document from two short fixtures, and nothing here touches a filesystem.
 */
export interface ExportAssets {
  js: string;
  css: string;
}

/**
 * The expression the renderer waits on before printing.
 *
 * Exported rather than inlined at the call site because it is half of a contract
 * whose other half is in the bundle: the bundle sets this global, the render
 * request waits for it. Naming it once is what keeps the two from drifting.
 */
export const EXPORT_READY_EXPRESSION = `window.${EXPORT_STATE_GLOBAL} === 'ready'`;

/**
 * JSON that is safe to embed inside a `<script>` element.
 *
 * A resume is candidate-supplied text and may contain anything, including the
 * characters that end a script element. `JSON.stringify` alone does not escape
 * them — a bullet reading `</script><img onerror=...>` would close the element
 * and the rest would be parsed as markup, inside a browser this service is about
 * to run. Escaping `<` at the source removes the whole class: no `<` survives
 * into the document, so no tag can be formed, whatever the text says.
 *
 * U+2028 and U+2029 are escaped for a different reason — they are literal line
 * terminators in JavaScript but legal inside a JSON string, so a resume
 * containing one would produce a syntax error rather than a document.
 */
function embeddableJson(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

/**
 * One self-contained HTML document: the resume, its presentation, the bundle
 * that draws it, and the fonts it is drawn in.
 *
 * "Self-contained" is a security property before it is a performance one. The
 * renderer never resolves a URL, so it cannot be steered — by a crafted resume
 * or by anything else — into fetching from the network, from a metadata service,
 * or from any origin at all. It also means the printed document cannot depend on
 * what the renderer's host happens to have installed, which is what makes the
 * file reproducible.
 */
export function buildExportDocument(
  payload: ExportPayload,
  assets: ExportAssets,
): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${isLetterPayload(payload) ? 'Cover letter' : 'Resume'}</title>
<style>
/*
 * Letter, with no printer margin of its own.
 *
 * The document already carries its margins — \`PAGE_MARGIN\` is inside the page
 * geometry the paginator measures against — so a margin here would be applied a
 * second time and every page would shift. \`preferCssPageSize\` makes the
 * renderer honour this rather than its own default.
 */
@page { size: 8.5in 11in; margin: 0; }
html, body { margin: 0; padding: 0; background: #fff; }
</style>
<style>${assets.css}</style>
</head>
<body>
<div id="cvgs-export-root"></div>
<script>window.${EXPORT_PAYLOAD_GLOBAL} = ${embeddableJson(payload)};
window.${EXPORT_STATE_GLOBAL} = 'pending';
window.${EXPORT_PAGES_GLOBAL} = 0;</script>
<script>${assets.js}</script>
</body>
</html>`;
}
