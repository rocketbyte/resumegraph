import type { ResumeObject } from '../resume.js';
import type { ResumePresentation } from '../template.js';

/**
 * What a render is a function of.
 *
 * Deliberately the stored document and nothing else — no viewport, no locale, no
 * clock, no session. Anything ambient reaching this shape would make the exported
 * file depend on where it was produced, which is the one property the export
 * exists to guarantee against.
 *
 * @pii Carries résumé text. An implementation must not log it, attach it to a
 * span, or persist it beyond the response.
 */
export interface RenderDocumentRequest {
  resume: ResumeObject;
  /** Absent means the default template with no overlay. */
  presentation?: ResumePresentation;
}

export interface RenderedDocument {
  /** The PDF, with a real text layer. */
  pdf: Uint8Array;
  /**
   * What produced these bytes — the document bundle and the engine that printed
   * it, together.
   *
   * Part of the cache key rather than implied by it: a template edit, a font
   * change or an engine upgrade must each invalidate every stored artifact, and
   * a version the renderer reports is the only thing that can express all three.
   */
  renderer_version: string;
}

/**
 * Producing the résumé as a file.
 *
 * The port exists so the application depends on "a document goes in, a PDF comes
 * out" and never on a browser, an HTTP shape or a vendor. Its implementation is
 * a private, stateless service; nothing about that reaches this file.
 */
export interface DocumentRenderer {
  render(request: RenderDocumentRequest): Promise<RenderedDocument>;
}
