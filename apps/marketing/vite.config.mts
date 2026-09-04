/// <reference types='vitest' />
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import {
  renderDocumentMock,
  renderFaq,
  renderFooterColumns,
  renderAffiliateExample,
  renderPricing,
  renderProblem,
  renderShowcase,
  renderStructuredData,
  type PricingCatalog,
} from './src/render.js';
import { resolveAppUrl } from './src/app-url.js';

/*
 * Held in a variable so the bundler that loads this config cannot resolve it
 * eagerly. Nx loads the config to compute the project graph — before anything is
 * built — and a literal `import '@cvgs/core'` would resolve to the package's
 * `dist` entry, which does not exist on a clean checkout. The build target
 * depends on `^build`, so by the time the hook below runs, `dist` is there.
 */
const CORE = '@cvgs/core';

const APP_URL = resolveAppUrl(process.env['MARKETING_APP_URL']);

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/marketing',
  server: { port: 4300, host: 'localhost' },
  preview: { port: 4300, host: 'localhost' },
  // Resolve workspace libs (@cvgs/*) to their TS source via the shared condition.
  resolve: {
    conditions: ['@cvgs/source', 'module', 'browser', 'development', 'default'],
  },
  plugins: [
    {
      name: 'cvgs-pricing',
      /*
       * The prices ship as text in the HTML rather than being fetched or
       * rendered client-side: a crawler, a link preview, and a visitor whose JS
       * hasn't run all need to see what the product costs. The catalog is the
       * only source — a price change lands here on the next build with no copy
       * edit.
       */
      async transformIndexHtml(html: string) {
        const catalog = (await import(CORE)) as unknown as PricingCatalog;
        return html
          .replace('<!--PRICING-->', renderPricing(catalog, APP_URL))
          .replace('<!--FAQ-->', renderFaq(catalog))
          .replace('<!--PROBLEM-->', renderProblem())
          .replace('<!--AFFILIATE_EXAMPLE-->', renderAffiliateExample(catalog))
          .replace('<!--SHOWCASE-->', renderShowcase())
          .replace('<!--DOCUMENT-->', renderDocumentMock())
          .replace('<!--FOOTER_COLUMNS-->', renderFooterColumns())
          .replace(
            '<!--STRUCTURED_DATA-->',
            renderStructuredData(catalog, APP_URL),
          )
          .replaceAll('%APP_URL%', APP_URL);
      },
    },
  ],
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
    /*
     * Three pages, one build. The legal documents carry none of the placeholders
     * the front page does, and `String.replace` on a marker that is not there is
     * a no-op — so `transformIndexHtml` runs over all three and only `%APP_URL%`
     * actually resolves on the legal ones, which is what they need.
     */
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        privacy: resolve(import.meta.dirname, 'privacy.html'),
        terms: resolve(import.meta.dirname, 'terms.html'),
        affiliates: resolve(import.meta.dirname, 'affiliates.html'),
      },
    },
  },
  test: {
    name: 'marketing',
    watch: false,
    globals: true,
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    reporters: ['default'],
  },
}));
