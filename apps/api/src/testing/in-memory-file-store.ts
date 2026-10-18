import type { ResumeExtractor, ResumeFileStore } from '@resumegraph/core';

/** In-memory `ResumeFileStore` for offline tests. */
export function createInMemoryFileStore(): ResumeFileStore & {
  keys(): string[];
} {
  const store = new Map<string, Uint8Array>();
  return {
    async put(key, data) {
      store.set(key, data);
      return { key };
    },
    async get(key) {
      return store.get(key) ?? null;
    },
    async delete(key) {
      store.delete(key);
    },
    async deletePrefix(prefix) {
      const matching = [...store.keys()].filter((k) => k.startsWith(prefix));
      for (const key of matching) store.delete(key);
      return matching.length;
    },
    keys() {
      return [...store.keys()];
    },
  };
}

/** Fake extractor: passthrough for text, a fixed string for anything else. */
export function createFakeExtractor(
  pdfText = 'EXTRACTED PDF TEXT',
): ResumeExtractor {
  return {
    async extractText(data, contentType) {
      return contentType === 'text/plain'
        ? new TextDecoder().decode(data)
        : pdfText;
    },
  };
}
