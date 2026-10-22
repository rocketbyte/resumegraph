/**
 * Write the `templates/{id}` configuration documents from the catalog.
 *
 * The catalog in `libs/core` decides which templates EXIST — it is code, because
 * a template without a renderer is a row that draws nothing. These documents
 * decide how the existing ones are OFFERED: enabled, ordered, featured, badged.
 * That is what an operator changes without a deploy (`resume-editor-surface`).
 *
 * Idempotent: it creates what is missing and leaves an operator's edits alone,
 * so running it twice is safe and running it after somebody has reordered the
 * chooser does not undo them.
 *
 * Deliberately a COMMAND, not a startup hook — the same reason
 * `sync-payment-plans` gives: provisioning as a side effect of a cold start is
 * how a preview deploy writes into shared state.
 *
 *   pnpm nx run api:seed-templates
 */
import {
  DEFAULT_TEMPLATE_ID,
  TEMPLATES,
  type TemplateId,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';

const COLLECTION = 'templates';

async function main(): Promise<void> {
  const ids = Object.keys(TEMPLATES) as TemplateId[];
  const collection = getDb().collection(COLLECTION);

  for (const [index, id] of ids.entries()) {
    const ref = collection.doc(id);
    const existing = await ref.get();
    if (existing.exists) {
      console.info(`= ${id} — already configured, left as it is`);
      continue;
    }
    await ref.set({
      enabled: true,
      order: index,
      // The default is what a freshly tailored résumé already uses; saying so in
      // the chooser is the one emphasis the catalog can justify on its own.
      featured: id === DEFAULT_TEMPLATE_ID,
    });
    console.info(`+ ${id} — configured (order ${index})`);
  }

  console.info(
    `\n${ids.length} template(s) in the catalog. Edit ${COLLECTION}/{id} to ` +
      'reorder, feature, badge or disable one — no deploy needed.',
  );
}

main().catch((err) => {
  console.error('[seed-templates] failed:', err);
  process.exitCode = 1;
});
