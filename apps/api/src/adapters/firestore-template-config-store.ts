import {
  TemplateConfigSchema,
  type TemplateConfig,
  type TemplateConfigStore,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';

const COLLECTION = 'templates';

/**
 * `TemplateConfigStore` backed by Firestore (`templates/{template_id}`).
 *
 * Holds operator configuration only — enabled, order, featured, badge — layered
 * over the code catalog by `resolveTemplates`. No personal data, no owner, and
 * therefore **no security rule**: the browser never reads this collection
 * directly (it calls `GET /templates`) and the Admin SDK bypasses rules, so the
 * default deny in `firestore.rules` is exactly right. Same reasoning already
 * recorded there for the payment collections.
 *
 * An absent collection or a malformed document means "no overrides" for it. An
 * unreachable database rejects, so `GET /templates` reports it and still
 * answers with the catalog: the editor opens either way, and the failure reaches
 * Sentry instead of a console line (`api-route-hygiene`, #156).
 */
export function createFirestoreTemplateConfigStore(): TemplateConfigStore {
  return {
    async list(): Promise<TemplateConfig[]> {
      const snap = await getDb().collection(COLLECTION).get();
      return snap.docs.flatMap((doc) => {
        const parsed = TemplateConfigSchema.safeParse({
          template_id: doc.id,
          ...doc.data(),
        });
        // One bad document must not hide every other template.
        if (!parsed.success) {
          console.warn('[templates] ignoring invalid config:', doc.id);
          return [];
        }
        return [parsed.data];
      });
    },
  };
}
