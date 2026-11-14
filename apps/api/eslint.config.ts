import baseConfig from '../../eslint.config';

export default [
  ...baseConfig,
  /*
   * Observability is a decorator, never an import (CLAUDE.md). Routes hold
   * resume text and answers, and adapters hold provider payloads: a span
   * attribute is the one part of a trace an author controls freely, so neither
   * may reach the SDK. Instrumentation is applied in the composition root
   * (`telemetry.ts`), and failures are reported through `deps.reportFailure`.
   */
  {
    files: ['src/routes/**/*.ts', 'src/adapters/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@sentry/*'],
              message:
                'Instrument in the composition root (telemetry.ts); report failures with deps.reportFailure.',
            },
            {
              group: ['**/telemetry.js', '**/instrument.js'],
              message:
                'Routes and adapters never import telemetry; it is applied as a decorator in the composition root.',
            },
          ],
        },
      ],
    },
  },
];
