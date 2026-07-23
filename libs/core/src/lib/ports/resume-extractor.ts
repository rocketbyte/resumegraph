/**
 * Extracts plain text from uploaded resume bytes. Implemented in `apps/api`
 * (text passthrough + PDF text extraction). Injected so the pipeline stays
 * offline-testable with a fake.
 */
export interface ResumeExtractor {
  extractText(data: Uint8Array, contentType: string): Promise<string>;
}
