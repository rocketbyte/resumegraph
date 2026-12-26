/// <reference types='vitest' />
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import {
  renderAffiliateExample,
  renderAffiliateHeadline,
  renderAffiliateTerms,
  renderAffiliateDescription,
  renderFaq,
  renderFooterColumns,
  renderPayMarks,
  renderSocialLinks,
  renderAreas,
  renderHeroShot,
  renderNav,
  renderPricingLede,
  renderStory,
  renderIncluded,
  renderCareerProfile,
  renderTracker,
  renderTrackerBoard,
  renderComparison,
  type LanguageCatalog,
  articleDate,
  renderArticle,
  renderArticleLd,
  renderBlogIndex,
  renderBreadcrumbs,
  renderHreflang,
  renderLangToggle,
  renderPricing,
  renderProblem,
  renderFit,
  renderProof,
  renderSubscribe,
  renderShowcase,
  renderStructuredData,
  renderHeroProof,
  renderHeroTrust,
  renderTemplateGallery,
  type PricingCatalog,
  type TemplateCatalog,
  type Rulebook,
} from './src/render.js';
import {
  LOCALES,
  PAGE_PATHS,
  type Locale,
  type PageKey,
} from './src/locale.js';
import { ARTICLE_COPY, type ArticleKey } from './src/blog.js';
import {
  EXAMPLES_COPY,
  exampleMeta,
  renderExample,
  renderExampleLd,
  renderExamplesIndex,
  type ExampleCatalog,
} from './src/examples.js';
import { SITE_URL } from './src/content.js';
import {
  renderLlmsTxt,
  renderSitemap,
  type SummaryCatalog,
} from './src/site-files.js';
import {
  resolveAppUrl,
  resolveSubscribeUrl,
  withAppLocale,
} from './src/app-url.js';

/*
 * Held in a variable so the bundler that loads this config cannot resolve it
 * eagerly. Nx loads the config to compute the project graph — before anything is
 * built — and a literal `import '@resumegraph/core'` would resolve to the package's
 * `dist` entry, which does not exist on a clean checkout. The build target
 * depends on `^build`, so by the time the hook below runs, `dist` is there.
 */
const CORE = '@resumegraph/core';

const APP_URL = resolveAppUrl(process.env['MARKETING_APP_URL']);
/*
 * Unset means no subscribe band. See `resolveSubscribeUrl`: a form posting to a
 * guessed destination is worse than no form.
 */
const SUBSCRIBE_URL = resolveSubscribeUrl(
  process.env['MARKETING_SUBSCRIBE_URL'],
);

/**
 * Which page, in which language, each source file is.
 *
 * The single place the two languages are joined. `render.ts` owns the URL each
 * pair resolves to; this owns which file is which — and between them nothing
 * about the locale is inferred from a filename twice.
 */
interface Route {
  page: PageKey;
  locale: Locale;
  crumb?: string;
  article?: ArticleKey;
  /** A resume example page: the template id it shows. */
  example?: string;
}

const ROUTES: Record<string, Route> = {
  'index.html': { page: 'home', locale: 'en' },
  'privacy/index.html': {
    page: 'privacy',
    locale: 'en',
    crumb: 'Privacy Policy',
  },
  'terms/index.html': {
    page: 'terms',
    locale: 'en',
    crumb: 'Terms of Service',
  },
  'affiliates/index.html': {
    page: 'affiliates',
    locale: 'en',
    crumb: 'Affiliate Programme',
  },
  'back-to-work/index.html': {
    page: 'backToWork',
    locale: 'en',
    crumb: 'Back to Work Program',
  },
  'job-tracker/index.html': {
    page: 'jobTracker',
    locale: 'en',
    crumb: 'Job Application Tracker',
  },
  'es/seguimiento-de-postulaciones/index.html': {
    page: 'jobTracker',
    locale: 'es',
    crumb: 'Seguimiento de postulaciones',
  },
  'job-search-calendar/index.html': {
    page: 'jobCalendar',
    locale: 'en',
    crumb: 'Job Search Calendar',
  },
  'es/calendario-de-busqueda-de-empleo/index.html': {
    page: 'jobCalendar',
    locale: 'es',
    crumb: 'Calendario de búsqueda de empleo',
  },
  'skills-assessments/index.html': {
    page: 'skillsAssessments',
    locale: 'en',
    crumb: 'Skills Assessments',
  },
  'es/evaluaciones-de-habilidades/index.html': {
    page: 'skillsAssessments',
    locale: 'es',
    crumb: 'Evaluaciones de habilidades',
  },
  'cover-letter-guide/index.html': {
    page: 'coverLetterGuide',
    locale: 'en',
    crumb: 'Cover Letter Guide',
  },
  'es/guia-carta-de-presentacion/index.html': {
    page: 'coverLetterGuide',
    locale: 'es',
    crumb: 'Guía de carta de presentación',
  },
  'es/index.html': { page: 'home', locale: 'es' },
  'es/privacidad/index.html': {
    page: 'privacy',
    locale: 'es',
    crumb: 'Política de Privacidad',
  },
  'es/terminos/index.html': {
    page: 'terms',
    locale: 'es',
    crumb: 'Términos del Servicio',
  },
  'es/afiliados/index.html': {
    page: 'affiliates',
    locale: 'es',
    crumb: 'Programa de Afiliados',
  },
  'es/de-vuelta-al-trabajo/index.html': {
    page: 'backToWork',
    locale: 'es',
    crumb: 'Programa De Vuelta al Trabajo',
  },
  /*
   * The 404 has no counterpart to pair with and must never be indexed, so it
   * gets no hreflang cluster and no canonical. It is listed here only so the
   * route table stays exhaustive — an unmapped path throws, and that guard is
   * worth more than the one entry it costs.
   */
  'blog/index.html': { page: 'blog', locale: 'en', crumb: 'Blog' },
  'es/blog/index.html': { page: 'blog', locale: 'es', crumb: 'Blog' },
  'blog/ats-safe-resume-format/index.html': {
    page: 'ats-format',
    locale: 'en',
    article: 'ats-format',
  },
  'blog/how-long-should-a-resume-be/index.html': {
    page: 'length',
    locale: 'en',
    article: 'length',
  },
  'blog/quantified-resume-bullets/index.html': {
    page: 'impact',
    locale: 'en',
    article: 'impact',
  },
  'blog/resume-dates-tense-and-voice/index.html': {
    page: 'dates-voice',
    locale: 'en',
    article: 'dates-voice',
  },
  'blog/resume-keywords-from-the-job-posting/index.html': {
    page: 'keywords',
    locale: 'en',
    article: 'keywords',
  },
  'blog/resume-sections-and-order/index.html': {
    page: 'sections',
    locale: 'en',
    article: 'sections',
  },
  'blog/six-second-resume-scan/index.html': {
    page: 'six-seconds',
    locale: 'en',
    article: 'six-seconds',
  },
  'es/blog/cuanto-debe-medir-un-curriculum/index.html': {
    page: 'length',
    locale: 'es',
    article: 'length',
  },
  'es/blog/fechas-tiempo-verbal-y-voz/index.html': {
    page: 'dates-voice',
    locale: 'es',
    article: 'dates-voice',
  },
  'es/blog/formato-de-curriculum-para-ats/index.html': {
    page: 'ats-format',
    locale: 'es',
    article: 'ats-format',
  },
  'es/blog/logros-cuantificados-en-el-curriculum/index.html': {
    page: 'impact',
    locale: 'es',
    article: 'impact',
  },
  'es/blog/los-seis-segundos-del-reclutador/index.html': {
    page: 'six-seconds',
    locale: 'es',
    article: 'six-seconds',
  },
  'es/blog/palabras-clave-de-la-oferta-en-el-curriculum/index.html': {
    page: 'keywords',
    locale: 'es',
    article: 'keywords',
  },
  'es/blog/secciones-del-curriculum/index.html': {
    page: 'sections',
    locale: 'es',
    article: 'sections',
  },
  '404.html': { page: 'home', locale: 'en' },
  'resume-examples/index.html': {
    page: 'examples',
    locale: 'en',
    crumb: EXAMPLES_COPY.en.crumb,
  },
  'es/ejemplos-de-curriculum/index.html': {
    page: 'examples',
    locale: 'es',
    crumb: EXAMPLES_COPY.es.crumb,
  },
};

/*
 * The example pages are not files: there is one shell per language, and each
 * page is rendered from it — at build by `generateBundle`, in development by
 * the clean-URL middleware. Their routes come from `PAGE_PATHS`, the same
 * table the canonical, the alternates and the sitemap read.
 */
const EXAMPLE_ROUTES: Record<string, Route> = Object.fromEntries(
  (Object.keys(PAGE_PATHS) as PageKey[])
    .filter((key) => key.startsWith('example:'))
    .flatMap((key) =>
      (['en', 'es'] as const).map((locale) => [
        PAGE_PATHS[key][locale].replace(/^\//, ''),
        { page: key, locale, example: key.slice('example:'.length) },
      ]),
    ),
);
const EXAMPLE_SHELL: Record<Locale, string> = {
  en: resolve(import.meta.dirname, 'shells/example.en.html'),
  es: resolve(import.meta.dirname, 'shells/example.es.html'),
};

/** The route for a page path, whether it is a file or generated. */
function routeFor(path: string): Route | undefined {
  const clean = path.replace(/^\/+/, '').split('?')[0];
  return (
    ROUTES[clean] ??
    EXAMPLE_ROUTES[clean.replace(/\/index\.html$/, '').replace(/\/$/, '')]
  );
}

export default defineConfig(() => ({
  root: import.meta.dirname,
  /*
   * This is a multi-page site, and saying so is load-bearing.
   *
   * Vite's default is `spa`, which serves the ROOT index.html for any path it
   * cannot resolve. So in development every extensionless URL — /affiliates,
   * /blog, /blog/<slug> — returned 200 with the home page: clicking a nav link
   * appeared to do nothing, and a broken link was indistinguishable from a
   * working one because nothing ever 404s.
   *
   * `mpa` turns the fallback off and resolves `/x` against `x/index.html`, which
   * is how the built artifact is laid out and how a static host serves it. Dev
   * and production now disagree about nothing.
   */
  appType: 'mpa',
  cacheDir: '../../node_modules/.vite/apps/marketing',
  server: { port: 4300, host: 'localhost' },
  preview: { port: 4300, host: 'localhost' },
  // Resolve workspace libs (@resumegraph/*) to their TS source via the shared condition.
  resolve: {
    conditions: [
      '@resumegraph/source',
      'module',
      'browser',
      'development',
      'default',
    ],
  },
  plugins: [
    {
      /*
       * What Firebase Hosting's `cleanUrls` does, in development.
       *
       * The site links `/affiliates`; the file is `affiliates/index.html`. In
       * production Firebase resolves that. Vite resolves `/affiliates/` but not
       * `/affiliates`, so without this every nav link 404s in dev — and with the
       * default `appType: 'spa'` it was worse: it served the home page at 200,
       * so clicking a link looked like nothing happened and a genuinely broken
       * link was indistinguishable from a working one.
       *
       * Dev-only. It changes no output, and it exists so that development and
       * the deployed site disagree about nothing.
       */
      name: 'cvgs-clean-urls',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          const url = req.url ?? '';
          const [path, query = ''] = url.split('?');
          if (
            path.length > 1 &&
            !path.endsWith('/') &&
            !/\.[a-z0-9]+$/i.test(path) &&
            existsSync(resolve(import.meta.dirname, `.${path}/index.html`))
          ) {
            req.url = `${path}/index.html${query ? `?${query}` : ''}`;
          }
          next();
        });
      },
    },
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
      transformIndexHtml: (html: string, ctx: { path: string }) =>
        renderPage(html, ctx.path),
    },
    {
      /*
       * The pages and files that are generated rather than written: the 34
       * resume example pages, from one shell per language through the same
       * `renderPage` as every other page; the sitemap, from the route table;
       * and `/llms.txt`, from the catalog.
       */
      name: 'cvgs-generated',
      /* After Vite's own HTML output, whose stylesheet link it copies. */
      enforce: 'post' as const,
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const url = req.url ?? '';
          const route = routeFor(url);
          try {
            if (route?.example) {
              const shell = readFileSync(EXAMPLE_SHELL[route.locale], 'utf8');
              const html = await server.transformIndexHtml(url, shell);
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.end(html);
              return;
            }
            if (url === '/sitemap.xml' || url === '/llms.txt') {
              const catalog = (await import(CORE)) as unknown as SummaryCatalog;
              res.setHeader(
                'Content-Type',
                url.endsWith('.xml')
                  ? 'application/xml'
                  : 'text/plain; charset=utf-8',
              );
              res.end(
                url.endsWith('.xml') ? renderSitemap() : renderLlmsTxt(catalog),
              );
              return;
            }
          } catch (error) {
            next(error);
            return;
          }
          next();
        });
      },
      async generateBundle(_options, bundle) {
        /* Each `/src/<name>.css` link in the shell, as the asset Vite built for it. */
        const built = Object.values(bundle).find(
          (f) =>
            f.type === 'asset' && f.fileName === 'resume-examples/index.html',
        );
        const source = built && 'source' in built ? String(built.source) : '';
        const cssLinks = new Map(
          [
            ...source.matchAll(
              /<link rel="stylesheet"[^>]*href="\/assets\/([a-z]+)-[^"]+\.css"[^>]*>/g,
            ),
          ].map((m) => [m[1], m[0]]),
        );
        for (const name of ['site', 'papers']) {
          if (!cssLinks.has(name))
            throw new Error(
              `No built ${name}.css link to copy onto the example pages`,
            );
        }
        for (const [path, route] of Object.entries(EXAMPLE_ROUTES)) {
          const shell = readFileSync(
            EXAMPLE_SHELL[route.locale],
            'utf8',
          ).replace(
            /<link rel="stylesheet" href="\/src\/([a-z]+)\.css" \/>/g,
            (link, name: string) => cssLinks.get(name) ?? link,
          );
          this.emitFile({
            type: 'asset',
            fileName: `${path}/index.html`,
            source: await renderPage(shell, path),
          });
        }
        const catalog = (await import(CORE)) as unknown as SummaryCatalog;
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: renderSitemap(),
        });
        this.emitFile({
          type: 'asset',
          fileName: 'llms.txt',
          source: renderLlmsTxt(catalog),
        });
      },
    },
  ],
  ...REST,
}));

/*
 * One page, rendered: the placeholders every shell carries, filled from the
 * catalog and the copy for that page's route. Used for the pages Vite builds
 * and for the pages generated from a shell, so the two cannot differ.
 */
async function renderPage(html: string, path: string): Promise<string> {
  const catalog = (await import(CORE)) as unknown as PricingCatalog;
  const route = routeFor(path);
  if (!route) throw new Error(`No locale mapping for page: ${path}`);
  const { page, locale, crumb, article, example } = route;
  const copy = LOCALES[locale];
  /*
   * The blog is rendered from `KNOWLEDGE_BASE` — the same rules, with
   * the same rationales, that `build-guide.ts` renders into the GUIDE the
   * agent is given. An article cannot recommend something the writer does
   * not do, because both read this object.
   */
  const kb = (catalog as unknown as { KNOWLEDGE_BASE: Rulebook })
    .KNOWLEDGE_BASE;

  let out = html;
  if (article) {
    const ac = ARTICLE_COPY[locale][article];
    out = out
      .replaceAll('<!--T-->', `${ac.title} — Resume Graph`)
      .replaceAll('<!--D-->', ac.description)
      .replace('<!--H1-->', ac.title)
      .replace('<!--SUB-->', articleDate(article, locale))
      .replace('<!--ARTICLE-->', renderArticle(kb, article, locale))
      .replace('<!--ARTICLE_LD-->', renderArticleLd(kb, article, locale));
  }
  const ex = catalog as unknown as ExampleCatalog;
  if (example) {
    const m = exampleMeta(ex, example, locale);
    out = out
      .replaceAll('<!--T-->', m.title)
      .replaceAll('<!--D-->', m.description)
      .replace('<!--H1-->', m.h1)
      .replace('<!--SUB-->', m.sub)
      .replace('<!--ARTICLE-->', renderExample(ex, example, locale, APP_URL))
      .replace(
        '<!--ARTICLE_LD-->',
        renderExampleLd(ex, example, locale, SITE_URL),
      );
  }
  if (page === 'examples') {
    const c = EXAMPLES_COPY[locale];
    out = out
      .replaceAll('<!--T-->', c.indexTitle)
      .replaceAll('<!--D-->', c.indexDescription)
      .replace('<!--H1-->', c.indexH1)
      .replace('<!--SUB-->', '')
      .replace('<!--EXAMPLES_INDEX-->', renderExamplesIndex(ex, locale));
  }

  const rendered = out
    .replace('<!--BLOG_INDEX-->', renderBlogIndex(kb, locale))
    .replace('<!--PRICING-->', renderPricing(catalog, APP_URL, copy))
    .replace('<!--FAQ-->', renderFaq(catalog, copy))
    .replace('<!--HERO_TRUST-->', renderHeroTrust(copy))
    .replace('<!--HERO_PROOF-->', renderHeroProof(catalog, copy))
    .replace('<!--PROBLEM-->', renderProblem(copy))
    .replace('<!--FIT-->', renderFit(copy))
    .replace('<!--PROOF-->', renderProof(kb, copy))
    .replace('<!--COMPARISON-->', renderComparison(copy))
    .replace('<!--SUBSCRIBE-->', renderSubscribe(SUBSCRIBE_URL, copy))
    .replace('<!--SHOWCASE-->', renderShowcase(copy))
    .replace('<!--CAREER_PROFILE-->', renderCareerProfile(copy))
    .replace('<!--TRACKER-->', renderTracker(copy))
    .replace('<!--TRACKER_BOARD-->', renderTrackerBoard(copy))
    .replace(
      '<!--INCLUDED-->',
      renderIncluded(catalog as unknown as LanguageCatalog, copy),
    )
    .replace('<!--NAV-->', renderNav(copy))
    .replace('<!--HERO_SHOT-->', renderHeroShot(copy))
    .replace('<!--AREAS-->', renderAreas(copy))
    .replace('<!--STORY-->', renderStory(copy))
    .replace('<!--PRICING_LEDE-->', renderPricingLede(catalog, copy))
    .replace('<!--FREE_ASSESSMENTS-->', String(catalog.PLANS.free.assessments))
    .replace(
      '<!--DAILY_ASSESSMENTS-->',
      String(catalog.DAILY_SAFETY_LIMITS.assessment),
    )
    .replace(
      '<!--TEMPLATE_GALLERY-->',
      renderTemplateGallery(
        catalog as unknown as TemplateCatalog,
        APP_URL,
        copy,
      ),
    )
    .replace('<!--FOOTER_COLUMNS-->', renderFooterColumns(copy))
    .replace('<!--PAY_MARKS-->', renderPayMarks(copy))
    .replace('<!--SOCIAL-->', renderSocialLinks(copy))
    .replace('<!--AFFILIATE_EXAMPLE-->', renderAffiliateExample(catalog, copy))
    .replace('<!--AFFILIATE_H1-->', renderAffiliateHeadline(locale))
    .replace('<!--AFFILIATE_TERMS-->', renderAffiliateTerms(catalog, copy))
    .replaceAll('__AFFILIATE_DESCRIPTION__', renderAffiliateDescription(locale))
    .replace('<!--HREFLANG-->', renderHreflang(page, locale))
    .replace(
      '<!--BREADCRUMBS-->',
      crumb ? renderBreadcrumbs(page, locale, crumb) : '',
    )
    .replace('<!--LANG_TOGGLE-->', renderLangToggle(page, locale))
    .replace(
      '<!--STRUCTURED_DATA-->',
      renderStructuredData(
        catalog as PricingCatalog & LanguageCatalog,
        APP_URL,
        copy,
      ),
    )
    .replaceAll('%APP_URL%', APP_URL);
  return withAppLocale(rendered, APP_URL, locale);
}

/* The build and test settings, spread into the config above. */
const REST = {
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
      /*
       * Every page except the root and the 404 is emitted as a DIRECTORY INDEX
       * (`privacy/index.html`, `blog/<slug>/index.html`).
       *
       * The site links extensionless — `/privacy`, `/blog/<slug>` — which only
       * resolved because Firebase Hosting has `cleanUrls` on. Anywhere else
       * those links are 404s: a plain static server, `vite preview`, a CDN
       * without clean URLs, or the built folder opened directly. Every internal
       * link past an index page was broken outside one host, and the dev server
       * hid it by guessing the `.html` itself.
       *
       * A directory index resolves on every static host there is, and still
       * resolves under `cleanUrls` — so the URLs in the canonical, the sitemap
       * and the hreflang cluster are unchanged. Only the file layout moved.
       */
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        privacy: resolve(import.meta.dirname, 'privacy/index.html'),
        terms: resolve(import.meta.dirname, 'terms/index.html'),
        affiliates: resolve(import.meta.dirname, 'affiliates/index.html'),
        esIndex: resolve(import.meta.dirname, 'es/index.html'),
        esPrivacidad: resolve(import.meta.dirname, 'es/privacidad/index.html'),
        esTerminos: resolve(import.meta.dirname, 'es/terminos/index.html'),
        esAfiliados: resolve(import.meta.dirname, 'es/afiliados/index.html'),
        backToWork: resolve(import.meta.dirname, 'back-to-work/index.html'),
        jobTracker: resolve(import.meta.dirname, 'job-tracker/index.html'),
        esSeguimiento: resolve(
          import.meta.dirname,
          'es/seguimiento-de-postulaciones/index.html',
        ),
        jobCalendar: resolve(
          import.meta.dirname,
          'job-search-calendar/index.html',
        ),
        esCalendario: resolve(
          import.meta.dirname,
          'es/calendario-de-busqueda-de-empleo/index.html',
        ),
        skillsAssessments: resolve(
          import.meta.dirname,
          'skills-assessments/index.html',
        ),
        esEvaluaciones: resolve(
          import.meta.dirname,
          'es/evaluaciones-de-habilidades/index.html',
        ),
        coverLetterGuide: resolve(
          import.meta.dirname,
          'cover-letter-guide/index.html',
        ),
        esGuiaCarta: resolve(
          import.meta.dirname,
          'es/guia-carta-de-presentacion/index.html',
        ),
        esDeVueltaAlTrabajo: resolve(
          import.meta.dirname,
          'es/de-vuelta-al-trabajo/index.html',
        ),
        notFound: resolve(import.meta.dirname, '404.html'),
        blogEn: resolve(import.meta.dirname, 'blog/index.html'),
        examplesEn: resolve(import.meta.dirname, 'resume-examples/index.html'),
        examplesEs: resolve(
          import.meta.dirname,
          'es/ejemplos-de-curriculum/index.html',
        ),
        blogEs: resolve(import.meta.dirname, 'es/blog/index.html'),
        a0: resolve(
          import.meta.dirname,
          'blog/ats-safe-resume-format/index.html',
        ),
        a1: resolve(
          import.meta.dirname,
          'blog/how-long-should-a-resume-be/index.html',
        ),
        a2: resolve(
          import.meta.dirname,
          'blog/quantified-resume-bullets/index.html',
        ),
        a3: resolve(
          import.meta.dirname,
          'blog/resume-dates-tense-and-voice/index.html',
        ),
        a4: resolve(
          import.meta.dirname,
          'blog/resume-keywords-from-the-job-posting/index.html',
        ),
        a5: resolve(
          import.meta.dirname,
          'blog/resume-sections-and-order/index.html',
        ),
        a6: resolve(
          import.meta.dirname,
          'blog/six-second-resume-scan/index.html',
        ),
        a7: resolve(
          import.meta.dirname,
          'es/blog/cuanto-debe-medir-un-curriculum/index.html',
        ),
        a8: resolve(
          import.meta.dirname,
          'es/blog/fechas-tiempo-verbal-y-voz/index.html',
        ),
        a9: resolve(
          import.meta.dirname,
          'es/blog/formato-de-curriculum-para-ats/index.html',
        ),
        a10: resolve(
          import.meta.dirname,
          'es/blog/logros-cuantificados-en-el-curriculum/index.html',
        ),
        a11: resolve(
          import.meta.dirname,
          'es/blog/los-seis-segundos-del-reclutador/index.html',
        ),
        a12: resolve(
          import.meta.dirname,
          'es/blog/palabras-clave-de-la-oferta-en-el-curriculum/index.html',
        ),
        a13: resolve(
          import.meta.dirname,
          'es/blog/secciones-del-curriculum/index.html',
        ),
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
};
