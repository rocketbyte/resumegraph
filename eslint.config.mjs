import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: [
      '**/dist',
      '**/out-tsc',
      '**/vitest.config.*.timestamp*',
      '**/vite.config.*.timestamp*',
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$'],
          depConstraints: [
            // --- scope boundaries (clean architecture) ---
            // apps/web -> libs/core + the shared brand tokens
            {
              sourceTag: 'scope:web',
              onlyDependOnLibsWithTags: [
                'scope:web',
                'scope:core',
                'scope:design',
              ],
            },
            // apps/marketing -> libs/core (the plan catalog) + tokens. It is a
            // static page: no API client, no auth, no agents.
            {
              sourceTag: 'scope:marketing',
              onlyDependOnLibsWithTags: [
                'scope:marketing',
                'scope:core',
                'scope:design',
              ],
            },
            // libs/ui-tokens -> nothing. CSS custom properties depend on no code.
            {
              sourceTag: 'scope:design',
              onlyDependOnLibsWithTags: ['scope:design'],
            },
            // apps/api -> libs/core + libs/agents
            {
              sourceTag: 'scope:api',
              onlyDependOnLibsWithTags: [
                'scope:api',
                'scope:core',
                'scope:agents',
              ],
            },
            // libs/agents -> libs/core (may use LangGraph, never Firebase/HTTP)
            {
              sourceTag: 'scope:agents',
              onlyDependOnLibsWithTags: ['scope:agents', 'scope:core'],
              bannedExternalImports: [
                'firebase-admin',
                'firebase-admin/*',
                'firebase-functions',
                'firebase-functions/*',
                'hono',
                // graph logic must stay provider-agnostic: no LLM SDK here
                '@langchain/anthropic',
                '@anthropic-ai/*',
              ],
            },
            // libs/core -> nothing internal (framework-free domain layer, zod only)
            {
              sourceTag: 'scope:core',
              onlyDependOnLibsWithTags: ['scope:core'],
              bannedExternalImports: [
                'firebase-admin',
                'firebase-admin/*',
                'firebase-functions',
                'firebase-functions/*',
                'hono',
                'langchain',
                '@langchain/*',
              ],
            },
            // --- type boundaries ---
            // an app may depend on libs (and, trivially, itself) ...
            {
              sourceTag: 'type:app',
              onlyDependOnLibsWithTags: ['type:app', 'type:lib'],
            },
            // ... but a lib must NEVER import an app.
            {
              sourceTag: 'type:lib',
              onlyDependOnLibsWithTags: ['type:lib'],
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      '**/*.ts',
      '**/*.tsx',
      '**/*.cts',
      '**/*.mts',
      '**/*.js',
      '**/*.jsx',
      '**/*.cjs',
      '**/*.mjs',
    ],
    // Override or add rules here
    rules: {},
  },
];
