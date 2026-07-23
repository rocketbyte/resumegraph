import { vi } from 'vitest';

// Stub firebase-admin/app so the singleton test never initializes a real app.
const { initSpy, fakeApp } = vi.hoisted(() => {
  const fakeApp = { name: 'fake-admin-app' };
  return { initSpy: vi.fn(() => fakeApp), fakeApp };
});

vi.mock('firebase-admin/app', () => ({
  getApps: () => [] as unknown[],
  initializeApp: initSpy,
}));

describe('Firebase Admin initialization', () => {
  it('initializes exactly once and returns a singleton', async () => {
    const { getFirebaseApp } = await import('./firebase.js');
    const a = getFirebaseApp();
    const b = getFirebaseApp();
    expect(a).toBe(fakeApp);
    expect(a).toBe(b);
    expect(initSpy).toHaveBeenCalledTimes(1);
  });
});
