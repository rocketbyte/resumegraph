/// <reference types='vitest/config' />
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  defineConfig,
  loadEnv,
  searchForWorkspaceRoot,
  type Plugin,
  type UserConfig,
} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import { paraglideVitePlugin } from '@inlang/paraglide-js';

/**
 * Source-map upload, and only when a token is present.
 *
 * A minified React stack trace names `t` in `index-a1b2.js` — enough to know
 * something broke, never enough to know what. Uploading the maps is what makes
 * a browser error report a diagnosis instead of an alert.
 *
 * Gated on the token so `pnpm nx build web` still works for anyone without
 * upload credentials: a contributor, a fork's CI, or a local production build.
 * A missing token means no upload, not a failed build.
 */
const uploadingSourceMaps = Boolean(process.env['SENTRY_AUTH_TOKEN']);

const sentryUpload = uploadingSourceMaps
  ? [
      sentryVitePlugin({
        authToken: process.env['SENTRY_AUTH_TOKEN'],
        org: process.env['SENTRY_ORG'],
        project: process.env['SENTRY_PROJECT'],
        release: { name: process.env['VITE_SENTRY_RELEASE'] },
        // Delete the maps after upload: they resolve stack traces for us, and
        // serving them publicly hands the app's source to anyone who asks.
        sourcemaps: { filesToDeleteAfterUpload: ['./dist/**/*.map'] },
      }),
    ]
  : [];

/**
 * `<meta name="cvgs-release">` when CI names the release (`release-versioning`,
 * #120), so anyone can tell which release a tab is running. A meta element, not
 * a script, so the CSP's script hash is untouched; absent locally and in tests.
 */
/**
 * The resumekit checkout this app is linked to (`pnpm dev:link`), if any.
 *
 * Installed from the registry, `@resumekit/react` resolves into pnpm's store
 * under `node_modules`; linked, it resolves to a sibling checkout, which Vite
 * must be allowed to serve. Found from the link itself, so there is nothing to
 * configure and nothing to forget to unset.
 */
function linkedResumekit(): string[] {
  try {
    const pkg = realpathSync(
      `${import.meta.dirname}/node_modules/@resumekit/react`,
    );
    return pkg.includes('/node_modules/') ? [] : [resolve(pkg, '../..')];
  } catch {
    return [];
  }
}

function releaseMeta(release: string | undefined): Plugin[] {
  if (!release) return [];
  return [
    {
      name: 'cvgs-release-meta',
      transformIndexHtml: () => [
        {
          tag: 'meta',
          attrs: { name: 'cvgs-release', content: release },
          injectTo: 'head',
        },
      ],
    },
  ];
}

/** The Firebase projects that hold real users' data (`.firebaserc`: `prod`). */
const PRODUCTION_PROJECTS = ['resume-graph-stack'];

/**
 * The dev server never signs anyone into production: a local app pointed at
 * the real project would read and write real accounts. Production builds are
 * unaffected — only `vite` serving on a developer's machine is refused.
 *
 * Checked when a dev server actually starts (`configureServer`), not when the
 * config is read: tools read this config in "serve" mode without serving —
 * Nx builds its project graph that way — and a CI build configured for
 * production must not be refused by it.
 */
function refuseProductionInDev(mode: string): Plugin {
  return {
    name: 'refuse-production-in-dev',
    apply: 'serve',
    configureServer() {
      if (process.env['VITEST']) return;
      const project = loadEnv(mode, `${import.meta.dirname}/../..`, 'VITE_')[
        'VITE_FIREBASE_PROJECT_ID'
      ];
      if (project && PRODUCTION_PROJECTS.includes(project)) {
        throw new Error(
          `The dev server must not use the production Firebase project (${project}). ` +
            'Use the emulator project (demo-cvgs) or staging; see .env.example.',
        );
      }
    },
  };
}

export default defineConfig(({ mode, command }) => config(mode, command));

/**
 * A shared resume's address (`/r/{link_id}`, #142) is served by the second
 * entry, `share.html`, as Hosting's rewrite does in production. The dev and
 * preview servers fall back to `index.html` for every unknown path otherwise.
 */
const shareEntry: Plugin = {
  name: 'share-entry',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url?.startsWith('/r/')) req.url = '/share.html';
      next();
    });
  },
  configurePreviewServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url?.startsWith('/r/')) req.url = '/share.html';
      next();
    });
  },
};

const config = (mode: string, command: 'build' | 'serve'): UserConfig => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/web',
  // Load VITE_* vars from the workspace-root .env so one file drives both apps.
  envDir: '../../',
  server: {
    port: 4200,
    host: 'localhost',
    fs: {
      allow: [
        searchForWorkspaceRoot(import.meta.dirname),
        ...linkedResumekit(),
      ],
    },
  },
  preview: {
    port: 4200,
    host: 'localhost',
  },
  plugins: [
    refuseProductionInDev(mode),
    shareEntry,
    /*
     * Compiles messages/{en,es}.json into one typed, tree-shakable function per
     * message (`src/paraglide`, generated and git-ignored). The locale is the
     * one chosen this session, else this device's remembered choice, else the
     * browser's languages, else English; the account's saved language is
     * applied once the profile loads — see `src/i18n/locale.tsx`.
     *
     * Only for the dev server, where it recompiles on save. A build and a test
     * run read what `web:i18n-compile` already wrote (both depend on it): with
     * the plugin in them too, CI's parallel build and tests each rewrote
     * `src/paraglide` while the other was reading it, and the build failed
     * on messages that were there a moment before.
     */
    command === 'serve' &&
      !process.env['VITEST'] &&
      paraglideVitePlugin({
        project: './project.inlang',
        outdir: './src/paraglide',
        strategy: [
          'globalVariable',
          'custom-device',
          'preferredLanguage',
          'baseLocale',
        ],
        emitTsDeclarations: true,
      }),
    react(),
    // Tailwind v4 and the shadcn/ui theme (`web-redesign`, #123).
    tailwindcss(),
    ...sentryUpload,
    ...releaseMeta(
      loadEnv(mode, `${import.meta.dirname}/../..`, 'VITE_RELEASE_VERSION')[
        'VITE_RELEASE_VERSION'
      ],
    ),
  ],
  /*
   * Compile-time flags the Sentry SDK checks around its own debug logging, so
   * the bundler can drop those branches entirely rather than shipping warning
   * strings no production user will ever see. `__SENTRY_TRACING__` stays on —
   * browser tracing is what joins a click to the API request it caused.
   */
  define: {
    __SENTRY_DEBUG__: false,
  },
  /*
   * Workspace libs (@resumegraph/*) resolve to their TS source through the shared
   * condition. `@resumekit/source` does the same for a LINKED resumekit
   * checkout; the published packages do not carry it, so an install from the
   * registry resolves their built `dist`. One React and one zod, whichever it
   * is: a linked checkout has its own copies, and two Reacts break every hook.
   */
  resolve: {
    // `@/…` is how the shadcn/ui components import each other (components.json).
    alias: [{ find: /^@\//, replacement: `${import.meta.dirname}/src/` }],
    conditions: [
      '@resumegraph/source',
      '@resumekit/source',
      'module',
      'browser',
      'development',
      'default',
    ],
    dedupe: ['react', 'react-dom', 'zod'],
  },
  // Uncomment this if you are using workers.
  // worker: {
  //  plugins: [],
  // },
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
    /*
     * Maps are generated ONLY when they are going to be uploaded and then
     * deleted from `dist` by the plugin above.
     *
     * Generating them unconditionally publishes them: `dist` is what Firebase
     * Hosting serves, so `index-abc.js.map` would be a public URL handing the
     * app's original source to anyone who asks. Sentry resolves stack traces
     * from its own uploaded copy and never needs the served one.
     */
    sourcemap: uploadingSourceMaps,
    /* The app, and the public page for a shared resume (#142). */
    rollupOptions: {
      input: {
        main: `${import.meta.dirname}/index.html`,
        share: `${import.meta.dirname}/share.html`,
      },
      output: {
        /*
         * Vite's own runtime (the import helper, the preload polyfill) in a
         * chunk of its own. Shared by both entries, it otherwise lands beside
         * the app's stylesheet, and the share entry, which must start the
         * resume's request before anything else, would wait for that
         * stylesheet first.
         */
        manualChunks: (id) =>
          /vite\/(preload-helper|modulepreload-polyfill)/.test(id)
            ? 'vite-runtime'
            : undefined,
      },
    },
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
  test: {
    name: 'web',
    watch: false,
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    /*
     * `@resumekit/react` ships its modules unbundled, each importing its own
     * stylesheet. Vitest would hand a dependency to Node as-is, and Node cannot
     * load `.css`; inlining it sends the package through Vite like source.
     */
    server: { deps: { inline: ['@resumekit/react'] } },
    /*
     * Well above vitest's 5s default, because this suite renders a real editor:
     * mounting the resume, typing into it, switching template and waiting for
     * the overlay to re-project takes seconds on an idle machine and 8-12s when
     * `nx run-many` has four projects competing for CPU.
     *
     * That produced a flake with the worst possible signature — green when
     * `web:test` runs alone, red inside `run-many`, and a DIFFERENT test each
     * time, so whoever is handed the CI failure cannot reproduce it and the
     * obvious fix (bump the one test that failed) just moves the flake to its
     * neighbour.
     *
     * Set for the project rather than per test for that reason: the slowness is
     * a property of the suite, not of one exceptional case. 20s is still far
     * below anything a genuine hang would sit under, so a real deadlock still
     * fails rather than passing slowly.
     */
    testTimeout: 20_000,
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8' as const,
    },
  },
});
