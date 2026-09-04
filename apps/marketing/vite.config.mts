/// <reference types='vitest' />
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import {
  renderAffiliateExample,
  renderDocumentMock,
  renderFaq,
  renderFooterColumns,
  renderBreadcrumbs,
  renderHreflang,
  renderLangToggle,
  renderPricing,
  renderProblem,
  renderShowcase,
  renderStructuredData,
  type PricingCatalog,
} from './src/render.js';
import { LOCALES, type Locale, type PageKey } from './src/locale.js';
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

/**
 * Which page, in which language, each source file is.
 *
 * The single place the two languages are joined. `render.ts` owns the URL each
 * pair resolves to; this owns which file is which — and between them nothing
 * about the locale is inferred from a filename twice.
 */
const ROUTES: Record<
  string,
  { page: PageKey; locale: Locale; crumb?: string }
> = {
  'index.html': { page: 'home', locale: 'en' },
  'privacy.html': { page: 'privacy', locale: 'en', crumb: 'Privacy Policy' },
  'terms.html': { page: 'terms', locale: 'en', crumb: 'Terms of Service' },
  'affiliates.html': {
    page: 'affiliates',
    locale: 'en',
    crumb: 'Affiliate Programme',
  },
  'es/index.html': { page: 'home', locale: 'es' },
  'es/privacidad.html': {
    page: 'privacy',
    locale: 'es',
    crumb: 'Política de Privacidad',
  },
  'es/terminos.html': {
    page: 'terms',
    locale: 'es',
    crumb: 'Términos del Servicio',
  },
  'es/afiliados.html': {
    page: 'affiliates',
    locale: 'es',
    crumb: 'Programa de Afiliados',
  },
  /*
   * The 404 has no counterpart to pair with and must never be indexed, so it
   * gets no hreflang cluster and no canonical. It is listed here only so the
   * route table stays exhaustive — an unmapped path throws, and that guard is
   * worth more than the one entry it costs.
   */
  '404.html': { page: 'home', locale: 'en' },
};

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
      /*
       * One transform, eight pages, two languages.
       *
       * The locale and the page are read from the FILE PATH rather than passed
       * in, because the path is the only thing that distinguishes these builds
       * and deriving it here keeps the mapping in one place. A page whose path
       * is not in the table would silently render in English, so an unknown path
       * throws instead — a missing entry should fail the build, not ship a
       * half-translated page.
       */
      async transformIndexHtml(html: string, ctx: { path: string }) {
        const catalog = (await import(CORE)) as unknown as PricingCatalog;
        const route = ROUTES[ctx.path.replace(/^\/+/, '')];
        if (!route) throw new Error(`No locale mapping for page: ${ctx.path}`);
        const { page, locale, crumb } = route;
        const copy = LOCALES[locale];
        return html
          .replace('<!--PRICING-->', renderPricing(catalog, APP_URL, copy))
          .replace('<!--FAQ-->', renderFaq(catalog, copy))
          .replace('<!--PROBLEM-->', renderProblem(copy))
          .replace('<!--SHOWCASE-->', renderShowcase(copy))
          .replace('<!--DOCUMENT-->', renderDocumentMock(copy))
          .replace('<!--FOOTER_COLUMNS-->', renderFooterColumns(copy))
          .replace(
            '<!--AFFILIATE_EXAMPLE-->',
            renderAffiliateExample(catalog, copy),
          )
          .replace('<!--HREFLANG-->', renderHreflang(page, locale))
          .replace(
            '<!--BREADCRUMBS-->',
            crumb ? renderBreadcrumbs(page, locale, crumb) : '',
          )
          .replace('<!--LANG_TOGGLE-->', renderLangToggle(page, locale))
          .replace(
            '<!--STRUCTURED_DATA-->',
            renderStructuredData(catalog, APP_URL, copy),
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
        esIndex: resolve(import.meta.dirname, 'es/index.html'),
        esPrivacidad: resolve(import.meta.dirname, 'es/privacidad.html'),
        esTerminos: resolve(import.meta.dirname, 'es/terminos.html'),
        esAfiliados: resolve(import.meta.dirname, 'es/afiliados.html'),
        notFound: resolve(import.meta.dirname, '404.html'),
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
