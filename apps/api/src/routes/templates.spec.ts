import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import { FakeLlm } from '../testing/fake-llm.js';
import {
  DEFAULT_TEMPLATE_ID,
  TEMPLATES,
  type OfferedTemplate,
  type TemplateConfigStore,
} from '@resumegraph/core';

/**
 * `GET /templates` — what the editor is allowed to offer.
 *
 * The property worth defending hardest: this route serves the catalog no matter
 * what the configuration store does, because an editor with no templates is a
 * broken screen and product configuration must not be able to cause one.
 */

const routing = {
  writerModel: 'writer-x',
  analystModel: 'analyst-x',
  extractorModel: 'extractor-x',
};

/**
 * `templateConfigStore` defaults to an EXPLICIT empty store.
 *
 * Letting it fall through to the composition root builds the real Firestore
 * adapter, which — with no project id, as on CI — spends five seconds failing to
 * connect before the adapter swallows the error. The route still served the
 * catalog; the test just took longer than its timeout to find out. A unit test
 * has no business reaching the network, and "nothing is configured" is exactly
 * what an empty store means.
 */
function appWith(
  templateConfigStore: TemplateConfigStore = { list: async () => [] },
) {
  const metering = createTestMetering();
  return createApp(
    buildDeps({
      llm: new FakeLlm([]),
      runStore: createInMemoryRunStore(),
      routing,
      meter: metering.meter,
      usageView: (uid) => metering.usageView(uid),
      owner: () => 'user-1',
      templateConfigStore,
    }),
  );
}

const list = async (app: ReturnType<typeof createApp>) =>
  (await (await app.request('/templates')).json()) as {
    templates: OfferedTemplate[];
  };

describe('GET /templates', () => {
  it('serves the catalog when nothing is configured', async () => {
    const { templates } = await list(appWith());
    expect(templates.map((t) => t.id)).toEqual(Object.keys(TEMPLATES));
  });

  it('carries the renderer-bound facts from the catalog', async () => {
    const { templates } = await list(appWith());
    const harvard = templates.find((t) => t.id === DEFAULT_TEMPLATE_ID);
    expect(harvard?.page).toBe(TEMPLATES[DEFAULT_TEMPLATE_ID].page);
    expect(harvard?.ats).toEqual([...TEMPLATES[DEFAULT_TEMPLATE_ID].ats]);
  });

  it('applies operator emphasis', async () => {
    const app = appWith({
      list: async () => [
        { template_id: DEFAULT_TEMPLATE_ID, featured: true, badge: 'Popular' },
      ],
    });
    const { templates } = await list(app);
    expect(templates[0].featured).toBe(true);
    expect(templates[0].badge).toBe('Popular');
  });

  it('still serves a template when the store throws', async () => {
    // Firestore being unreachable must not take the editor down with it.
    const app = appWith({
      list: async () => {
        throw new Error('firestore unreachable');
      },
    });
    const res = await app.request('/templates');
    expect(res.status).toBe(200);
    const { templates } = (await res.json()) as {
      templates: OfferedTemplate[];
    };
    expect(templates.length).toBeGreaterThan(0);
  });

  it('still serves a template when configuration disables everything', async () => {
    const app = appWith({
      list: async () =>
        (Object.keys(TEMPLATES) as (keyof typeof TEMPLATES)[]).map((id) => ({
          template_id: id,
          enabled: false,
        })),
    });
    const { templates } = await list(app);
    expect(templates).toHaveLength(1);
    expect(templates[0].id).toBe(DEFAULT_TEMPLATE_ID);
  });

  it('describes the product, not the caller', async () => {
    // Not owner-scoped by design: same body for everyone, no personal data.
    const body = await (await appWith().request('/templates')).text();
    expect(body).not.toMatch(/user-1|owner|resume_text|uid/);
  });
});
