import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: [
      '**/dist',
      // The PDF bundle staged from @resumekit/export: minified third-party output.
      '**/.export-bundle',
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
            // apps/web -> libs/core + the shared brand tokens (+ the document, `@resumekit/react`)
            {
              sourceTag: 'scope:web',
              onlyDependOnLibsWithTags: [
                'scope:web',
                'scope:core',
                'scope:design',
                'scope:billing',
              ],
            },
            // apps/render -> the schemas the document is drawn from, and
            // nothing else. It is a renderer: it holds no state, reads no store,
            // and knows no account.
            {
              sourceTag: 'scope:render',
              onlyDependOnLibsWithTags: [
                'scope:render',
                'scope:core',
                'scope:design',
              ],
            },
            // apps/marketing -> libs/core (the plan catalog) + tokens. It is a
            // static page: no API client, no auth, no agents. Templates only
            // through `@resumekit/react/static`, at build time (see its eslint).
            {
              sourceTag: 'scope:marketing',
              onlyDependOnLibsWithTags: [
                'scope:marketing',
                'scope:core',
                'scope:design',
                'scope:billing',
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
                '@resumekit/react',
                '@resumekit/react/*',
              ],
            },
            // libs/ui-tokens -> nothing. CSS custom properties depend on no code.
            {
              sourceTag: 'scope:design',
              onlyDependOnLibsWithTags: ['scope:design'],
              bannedExternalImports: ['@resumekit/react', '@resumekit/react/*'],
            },
            // apps/api -> libs/core + libs/agents
            {
              sourceTag: 'scope:api',
              onlyDependOnLibsWithTags: [
                'scope:api',
                'scope:core',
                'scope:agents',
              ],
              // The document is drawn only by the web app and the marketing site.
              // The API ships its export bundle as an opaque asset, never an import.
              bannedExternalImports: ['@resumekit/react', '@resumekit/react/*'],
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
                // no document rendering in the graph
                '@resumekit/react',
                '@resumekit/react/*',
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
                // the schemas only; never the React document
                '@resumekit/react',
                '@resumekit/react/*',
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
