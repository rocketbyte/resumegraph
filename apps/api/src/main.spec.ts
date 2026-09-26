import { app, api, apiWork } from './main.js';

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
  type Endpoint = {
    maxInstances?: unknown;
    minInstances?: unknown;
    concurrency?: number;
    availableMemoryMb?: number;
  };
  const endpointOf = (fn: unknown) =>
    (fn as { __endpoint: Endpoint }).__endpoint;

  it('bounds both functions by a deploy-time ceiling', () => {
    expect(String(endpointOf(api).maxInstances)).toContain('API_MAX_INSTANCES');
    expect(String(endpointOf(apiWork).maxInstances)).toContain(
      'WORK_MAX_INSTANCES',
    );
  });

  it('gives quick requests high concurrency and a warm instance', () => {
    expect(endpointOf(api).concurrency).toBe(80);
    expect(String(endpointOf(api).minInstances)).toContain('API_MIN_INSTANCES');
  });

  it('gives long work room: 8 per instance in 1 GiB', () => {
    expect(endpointOf(apiWork).concurrency).toBe(8);
    expect(endpointOf(apiWork).availableMemoryMb).toBe(1024);
  });
});
