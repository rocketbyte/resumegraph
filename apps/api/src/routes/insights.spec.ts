import { describe, expect, it } from 'vitest';
import { InsightsSchema } from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import {
  createInMemoryApplicationStore,
  createInMemoryProfileStore,
} from '../dev/memory.js';
import { createTestMetering } from '../testing/in-memory-meter.js';

function makeApp() {
  const metering = createTestMetering();
  return createApp(
    buildDeps({
      applicationStore: createInMemoryApplicationStore(),
      profileStore: createInMemoryProfileStore(),
      meter: metering.meter,
      usageView: metering.usageView,
      owner: () => 'user-1',
    }),
  );
}

const post = (
  app: ReturnType<typeof makeApp>,
  path: string,
  body: unknown,
  method = 'POST',
) =>
  app.request(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('GET /insights', () => {
  it('counts what was applied to, archived included, with no rate below five', async () => {
    const app = makeApp();
    await post(app, '/applications', {
      title: 'A',
      company: 'Acme',
      stage: 'applied',
    });
    const archived = (await (
      await post(app, '/applications', {
        title: 'B',
        company: 'Globex',
        stage: 'applied',
      })
    ).json()) as { id: string };
    await post(
      app,
      `/applications/${archived.id}/archive`,
      { archived: true },
      'PUT',
    );
    await post(app, '/applications', { title: 'C', company: 'Initech' });

    const res = await app.request('/insights?period=30d&tz=UTC');
    const body = InsightsSchema.parse(await res.json());
    expect(body.applied).toBe(2);
    expect(body.response).not.toHaveProperty('rate');
    expect(body.weekly).toHaveLength(12);
  });

  it('carries the weekly goal set on the profile', async () => {
    const app = makeApp();
    expect(
      (await post(app, '/me', { weekly_application_goal: 5 }, 'PATCH')).status,
    ).toBe(200);
    const body = InsightsSchema.parse(
      await (await app.request('/insights')).json(),
    );
    expect(body.goal).toBe(5);
  });

  it('refuses an unknown period', async () => {
    const res = await makeApp().request('/insights?period=forever');
    expect(res.status).toBe(400);
  });
});
