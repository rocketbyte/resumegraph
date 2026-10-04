import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: [
      '**/dist',
      // The built export bundle: minified third-party output, not source.
      '**/dist-export',
      '**/dist-static',
      '**/out-tsc',
      // Paraglide's compiled messages: generated from apps/web/messages.
      '**/src/paraglide',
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
            // apps/web -> libs/core + the shared brand tokens + the document
            {
              sourceTag: 'scope:web',
              onlyDependOnLibsWithTags: [
                'scope:web',
                'scope:core',
                'scope:design',
                'scope:billing',
                'scope:templates',
              ],
            },
            // apps/render -> the document and the schemas it is drawn from, and
            // nothing else. It is a renderer: it holds no state, reads no store,
            // and knows no account.
            {
              sourceTag: 'scope:render',
              onlyDependOnLibsWithTags: [
                'scope:render',
                'scope:templates',
                'scope:core',
                'scope:design',
              ],
            },
            // libs/resume-templates -> the schemas and the tokens. The document
            // is the one thing the editor and the PDF renderer share, so it must
            // be drawable anywhere: the bans below are what keep it that way. A
            // template that could reach a server SDK or an HTTP client would be
            // a second application, and the fidelity the whole export rests on
            // would be a test rather than a fact.
            {
              sourceTag: 'scope:templates',
              onlyDependOnLibsWithTags: [
                'scope:templates',
                'scope:core',
                'scope:design',
              ],
              bannedExternalImports: [
                'firebase',
                'firebase/*',
                'firebase-admin',
                'firebase-admin/*',
                'firebase-functions',
                'firebase-functions/*',
                'hono',
                // no data fetching: a document is drawn from what it is given
                '@tanstack/*',
                'axios',
                // no routing: the document does not own navigation
                'react-router',
                'react-router-dom',
                // no model SDK: nothing here writes a resume
                'langchain',
                '@langchain/*',
                '@anthropic-ai/*',
              ],
            },
            // apps/marketing -> libs/core (the plan catalog) + tokens. It is a
            // static page: no API client, no auth, no agents. Templates only
            // through their static renderer, at build time (see its eslint).
            {
              sourceTag: 'scope:marketing',
              onlyDependOnLibsWithTags: [
                'scope:marketing',
                'scope:core',
                'scope:design',
                'scope:billing',
                'scope:templates',
              ],
            },
            // libs/ui-billing -> the catalog and the tokens, and nothing else.
            // It renders a priced selection, so it must reach the catalog it
            // derives every figure from and the tokens it is styled with. The
            // bans are the point: a component library that could import a
            // payment SDK, a router, or a data client would stop being
            // presentation and start being a second place pricing rules live.
            {
              sourceTag: 'scope:billing',
              onlyDependOnLibsWithTags: [
                'scope:billing',
                'scope:core',
                'scope:design',
              ],
              bannedExternalImports: [
                // no payment provider may be named in presentation
                '@paypal/*',
                'paypal-*',
                '@stripe/*',
                'stripe',
                // no routing: a shared component does not own navigation
                'react-router',
                'react-router-dom',
                // no data fetching: every figure comes from the catalog
                'firebase',
                'firebase/*',
                'firebase-admin',
                'firebase-admin/*',
                '@tanstack/*',
                'axios',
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
