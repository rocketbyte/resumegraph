import { UnsupportedMediaTypeError, type ResumeExtractor } from '@cvgs/core';

/**
 * Extracts text from resume uploads: `text/plain` decodes UTF-8; `application/pdf`
 * uses `unpdf` (serverless-friendly, no native deps), loaded lazily so the text
 * path stays light. Unsupported types throw a typed error.
 */
export function createResumeExtractor(): ResumeExtractor {
  return {
    async extractText(data: Uint8Array, contentType: string): Promise<string> {
      if (contentType === 'text/plain') {
        return new TextDecoder().decode(data);
      }
      if (contentType === 'application/pdf') {
        const { extractText, getDocumentProxy } = await import('unpdf');
        const pdf = await getDocumentProxy(data);
        const { text } = await extractText(pdf, { mergePages: true });
        return Array.isArray(text) ? text.join('\n') : text;
      }
      throw new UnsupportedMediaTypeError(contentType);
    },
  };
}
