import * as jsoncParser from 'jsonc-eslint-parser';
import baseConfig from '../../eslint.config';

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
          // Required peer dependency of @langchain/langgraph, provided here but
          // not imported directly.
          ignoredDependencies: ['@langchain/core'],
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
