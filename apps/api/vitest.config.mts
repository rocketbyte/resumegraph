import { defineConfig } from 'vitest/config';

export default defineConfig(() => ({
  root: __dirname,
  cacheDir: '../../node_modules/.vite/apps/api',
  test: {
    name: 'api',
    watch: false,
    globals: true,
    environment: 'node',
    /*
     * No test may reach Firebase.
     *
     * `buildDeps` picks in-memory stores only when this is set, so a spec that
     * overrides some stores and not others silently got real Firestore adapters
     * for the rest. That passed on any machine with `gcloud auth
     * application-default login` — by talking to the real project — and failed
     * in CI, where there are no credentials. The suite was both hitting
     * production data and hiding it behind a green local run.
     *
     * Set here rather than per-spec so it cannot be forgotten by the next one.
     * The few tests that exercise the production branch stub the variable
     * themselves and restore it.
     */
    env: { CVGS_STORE: 'memory' },
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8' as const,
    },
  },
}));
