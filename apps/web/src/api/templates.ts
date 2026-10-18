import { type OfferedTemplate } from '@resumegraph/core';
import { getJson } from './http.js';

/**
 * The templates the editor may offer (#31).
 *
 * Not owner-scoped: this describes the product, so the response is the same for
 * every caller and carries no personal data.
 */
export interface TemplateClient {
  listTemplates(): Promise<OfferedTemplate[]>;
}

export function createTemplateClient(): TemplateClient {
  return {
    listTemplates: async () =>
      (await getJson<{ templates: OfferedTemplate[] }>('/templates')).templates,
  };
}
