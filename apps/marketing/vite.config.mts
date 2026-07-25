/// <reference types='vitest' />
import { defineConfig } from 'vite';
import { renderPricing } from './src/pricing.js';

/** Where the CTAs send a visitor. The app owns sign-in; this page never does. */
const APP_URL =
  process.env['MARKETING_APP_URL'] ?? 'https://app.resumegraph.io';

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
      transformIndexHtml(html: string) {
        return html
          .replace('<!--PRICING-->', renderPricing(APP_URL))
          .replaceAll('%APP_URL%', APP_URL);
      },
    },
  ],
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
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
