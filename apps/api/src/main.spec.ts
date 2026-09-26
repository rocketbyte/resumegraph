import { app, api } from './main.js';

describe('cvgs-api', () => {
  it('GET /health returns ok with wired deps', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ status: 'ok', service: 'cvgs-api' });
  });

  it('exports the Cloud Functions v2 HTTPS entry', () => {
    // onRequest returns a callable express-style handler.
    expect(typeof api).toBe('function');
  });
});

describe('deploy options', () => {
  it('declares a maximum instance count', () => {
    const endpoint = (
      api as unknown as { __endpoint: { maxInstances?: number } }
    ).__endpoint;
    expect(endpoint.maxInstances).toBeGreaterThan(0);
  });
});
