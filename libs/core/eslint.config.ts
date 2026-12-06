import * as jsoncParser from 'jsonc-eslint-parser';
import baseConfig from '../../eslint.config';
import { readFileSync } from 'node:fs';

/*
 * `pnpm dev:link` points `@resumekit/schema` at a local checkout through a
 * `link:` override, which is no version at all. The check stays strict for
 * every other state, including everything CI and the pre-commit hook see.
 */
const resumekitLinked = readFileSync(
  new URL('../../pnpm-workspace.yaml', import.meta.url),
  'utf8',
).includes('# pnpm dev:link — local only, never commit');

export default [
  ...baseConfig,
  {
    files: ['**/*.json'],
    rules: {
      '@nx/dependency-checks': [
        'error',
        {
          ignoredFiles: [
            '{projectRoot}/eslint.config.{js,cjs,mjs,ts,cts,mts}',
            '{projectRoot}/vitest.config.{js,ts,mjs,mts}',
          ],
          ignoredDependencies: resumekitLinked ? ['@resumekit/schema'] : [],
        },
      ],
    },
    languageOptions: {
      parser: jsoncParser,
    },
  },
  {
    ignores: ['**/out-tsc'],
  },
];
