import type { ArticleKey } from './blog.js';
import { renderTemplatePaper } from './gallery/papers.js';
import type { TemplatePreview } from './gallery/types.js';
import { esc } from './html.js';
import {
  EXAMPLES_BASE,
  LOCALES,
  PAGE_PATHS,
  type ExampleKey,
  type Locale,
} from './locale.js';
import { articlePath } from './render.js';

/**
 * The resume example pages: one per template, in each language.
 *
 * Every leading resume product runs this content engine — "registered nurse
 * resume example", "free ATS resume template". Here one page answers both: the
 * example IS the template's page, so the site publishes one strong page per
 * template rather than two thin, overlapping ones.
 *
 * The candidates are the gallery's, and INVENTED — labelled so on every page,
 * and never described to a search engine as a person.
 */

/** The slice of `@cvgs/core` these pages read. */
export interface ExampleCatalog {
  TEMPLATES: Record<
    string,
    { name: string; description: string; ats: readonly string[] }
  >;
}

interface ExamplesCopy {
  indexTitle: string;
  indexDescription: (templates: number) => string;
  indexH1: string;
  indexLede: (templates: number) => string;
  crumb: string;
  h1: (role: string) => string;
  title: (role: string) => string;
  description: (role: string, template: string) => string;
  sub: (template: string) => string;
  lede: (role: string, template: string) => string;
  use: (template: string) => string;
  match: string;
  about: (template: string) => string;
  /** English pages list the catalog's guarantees; see `renderExample`. */
  guarantees: string;
  guaranteesCount: (n: number) => string;
  guaranteesMore: string;
  tipsTitle: string;
  tips: readonly { text: string; article: ArticleKey }[];
  more: string;
  templateLabel: (template: string) => string;
}

const SUFFIX = ' — Resume Graph';
/* Inside the 60 characters a result shows; the brand goes first when it must. */
const fit = (title: string) =>
  (title + SUFFIX).length <= 60 ? title + SUFFIX : title;

export const EXAMPLES_COPY: Record<Locale, ExamplesCopy> = {
  en: {
    indexTitle: 'Resume examples by job — Resume Graph',
    indexDescription: (n) =>
      `${n} invented resume examples, each in its own ATS-safe template. See how a strong resume is built, then match yours to a job description.`,
    indexH1: 'Resume examples',
    indexLede: (n) =>
      `${n} invented resumes, one for each template — different jobs, each written to the conventions recruiters and screening systems read. Use any as a model, or start on its template.`,
    crumb: 'Resume examples',
    h1: (role) => `${role} resume example`,
    title: (role) => fit(`${role} Resume Example`),
    description: (role, template) =>
      `An invented ${role} resume in the ${template} template: ATS-safe, with quantified bullets. Use it as a model, then tailor yours.`,
    sub: (template) => `Invented example · ${template} template`,
    lede: (role, template) =>
      `An invented ${role} resume, written to show the ${template} template as a full document. Nobody here is a customer — use it as a model, then match your own resume to the job you want.`,
    use: (template) => `Use the ${template} template`,
    match: 'Match your resume to a job description',
    about: (template) => `About the ${template} template`,
    guarantees: 'What makes it ATS-safe',
    guaranteesCount: (n) =>
      `It declares ${n} format guarantees a screening system can rely on.`,
    guaranteesMore: 'How ATS-safe formatting works',
    tipsTitle: 'What this example does well',
    tips: [
      {
        text: 'Every bullet leads with a result and a number, not a duty.',
        article: 'impact',
      },
      {
        text: 'Its skills use the words postings screen on.',
        article: 'keywords',
      },
      {
        text: 'One clean layout that a screening system reads in order.',
        article: 'ats-format',
      },
    ],
    more: 'More resume examples',
    templateLabel: (template) => `${template} template`,
  },
  es: {
    indexTitle: 'Ejemplos de currículum por puesto — Resume Graph',
    indexDescription: (n) =>
      `${n} ejemplos de currículum inventados, cada uno en su plantilla apta para ATS. Mira cómo se construye uno sólido y adapta el tuyo a una oferta.`,
    indexH1: 'Ejemplos de currículum',
    indexLede: (n) =>
      `${n} currículums inventados, uno por plantilla: puestos distintos, cada uno escrito con las convenciones que leen reclutadores y sistemas de selección. Úsalos como modelo o empieza con su plantilla.`,
    crumb: 'Ejemplos de currículum',
    h1: (role) => `Ejemplo de currículum: ${role}`,
    title: (role) => fit(`Ejemplo de currículum: ${role}`),
    description: (role, template) =>
      `Un currículum inventado de ${role} en la plantilla ${template}, apto para ATS. Úsalo como modelo y adapta el tuyo a cada oferta.`,
    sub: (template) => `Ejemplo inventado · plantilla ${template}`,
    lede: (role, template) =>
      `Un currículum inventado de ${role}, escrito para mostrar la plantilla ${template} como un documento completo. Nadie aquí es cliente: úsalo como modelo y luego adapta tu currículum al puesto que quieres.`,
    use: (template) => `Usar la plantilla ${template}`,
    match: 'Adapta tu currículum a una oferta',
    about: (template) => `Sobre la plantilla ${template}`,
    guarantees: 'Qué la hace apta para ATS',
    guaranteesCount: (n) =>
      `Declara ${n} garantías de formato en las que un sistema de selección puede confiar.`,
    guaranteesMore: 'Cómo funciona el formato apto para ATS',
    tipsTitle: 'Qué hace bien este ejemplo',
    tips: [
      {
        text: 'Cada logro empieza con un resultado y una cifra, no con una tarea.',
        article: 'impact',
      },
      {
        text: 'Sus habilidades usan las palabras que filtran las ofertas.',
        article: 'keywords',
      },
      {
        text: 'Un formato limpio que un sistema de selección lee en orden.',
        article: 'ats-format',
      },
    ],
    more: 'Más ejemplos de currículum',
    templateLabel: (template) => `Plantilla ${template}`,
  },
};

const previewsFor = (locale: Locale) =>
  LOCALES[locale].templateGallery.previews as Record<string, TemplatePreview>;

/** The role as a page names it: "Registered Nurse · Critical Care" → "Registered Nurse". */
const roleOf = (p: TemplatePreview) => (p.role.split('·')[0] ?? p.role).trim();

export const exampleKey = (id: string): ExampleKey => `example:${id}`;
export const examplePath = (id: string, locale: Locale) =>
  PAGE_PATHS[exampleKey(id)][locale];

/** The title and description a page carries, inside SERP limits (tested). */
export function exampleMeta(
  catalog: ExampleCatalog,
  id: string,
  locale: Locale,
): { title: string; description: string; h1: string; sub: string } {
  const c = EXAMPLES_COPY[locale];
  const role = roleOf(previewsFor(locale)[id]);
  const template = catalog.TEMPLATES[id].name;
  return {
    title: c.title(role),
    description: c.description(role, template),
    h1: c.h1(role),
    sub: c.sub(template),
  };
}

/** One example page's body. */
export function renderExample(
  catalog: ExampleCatalog,
  id: string,
  locale: Locale,
  appUrl: string,
): string {
  const c = EXAMPLES_COPY[locale];
  const copy = LOCALES[locale];
  const p = previewsFor(locale)[id];
  const tpl = catalog.TEMPLATES[id];
  const role = roleOf(p);
  const ids = Object.keys(previewsFor(locale));
  const at = ids.indexOf(id);
  const others = [1, 2, 3, 4].map((n) => ids[(at + n) % ids.length]);

  /*
   * The catalog's description and guarantees are written in English, and
   * their Spanish lives in the web app, which this app may not import. So the
   * English page lists them and the Spanish one states how many there are and
   * links to the Spanish article — rather than a second, drifting translation.
   */
  const guarantees =
    locale === 'en'
      ? `<p>${esc(tpl.description)}</p>
        <h2>${esc(c.guarantees)}</h2>
        <ul class="ex__ats">${tpl.ats.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>`
      : `<h2>${esc(c.guarantees)}</h2>
        <p>${esc(c.guaranteesCount(tpl.ats.length))} <a href="${esc(
          articlePath('ats-format', locale),
        )}">${esc(c.guaranteesMore)} →</a></p>`;

  return `<p class="legal__lede">${esc(c.lede(role, tpl.name))}</p>
        <div class="ex__sheet">
          <div class="tp tp--${esc(id)}">
            ${renderTemplatePaper(id, p, copy.templateGallery.sections)}
          </div>
        </div>
        <p class="ex__actions">
          <a class="btn btn--primary" href="${esc(
            `${appUrl}?template=${encodeURIComponent(id)}&from=example`,
          )}">${esc(c.use(tpl.name))}</a>
          <a class="ex__match" href="${locale === 'es' ? '/es#como' : '/#how'}">${esc(c.match)} →</a>
        </p>
        <h2>${esc(c.about(tpl.name))}</h2>
        ${guarantees}
        <h2>${esc(c.tipsTitle)}</h2>
        <ul class="ex__tips">${c.tips
          .map(
            (t) =>
              `<li>${esc(t.text)} <a href="${esc(articlePath(t.article, locale))}">→</a></li>`,
          )
          .join('')}</ul>
        <h2>${esc(c.more)}</h2>
        <ul class="related">${others
          .map((o) => {
            const op = previewsFor(locale)[o];
            return `<li><a href="${esc(examplePath(o, locale))}">${esc(c.h1(roleOf(op)))}</a>
            <p>${esc(c.templateLabel(catalog.TEMPLATES[o].name))}</p></li>`;
          })
          .join('')}</ul>`;
}

/** The index: every example, each a thumbnail of its template. */
export function renderExamplesIndex(
  catalog: ExampleCatalog,
  locale: Locale,
): string {
  const c = EXAMPLES_COPY[locale];
  const copy = LOCALES[locale];
  const previews = previewsFor(locale);
  const cards = Object.keys(previews)
    .map((id) => {
      const p = previews[id];
      return `<li class="tpl">
            <a class="ex__card" href="${esc(examplePath(id, locale))}">
              <span class="tpl__frame">
                <span class="tp tp--${esc(id)}" aria-hidden="true">${renderTemplatePaper(
                  id,
                  p,
                  copy.templateGallery.sections,
                )}</span>
              </span>
              <span class="ex__role">${esc(c.h1(roleOf(p)))}</span>
              <span class="ex__tpl">${esc(c.templateLabel(catalog.TEMPLATES[id].name))}</span>
            </a>
          </li>`;
    })
    .join('\n          ');
  return `<p class="legal__lede">${esc(c.indexLede(Object.keys(previews).length))}</p>
        <ul class="ex__grid">
          ${cards}
        </ul>`;
}

/**
 * Breadcrumbs only. The candidates are invented, so no `Person` — telling a
 * search engine that a fabricated person exists is a false claim.
 */
export function renderExampleLd(
  catalog: ExampleCatalog,
  id: string,
  locale: Locale,
  site: string,
): string {
  const c = EXAMPLES_COPY[locale];
  const home = new URL(locale === 'es' ? '/es' : '/', site).toString();
  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Resume Graph', item: home },
      {
        '@type': 'ListItem',
        position: 2,
        name: c.crumb,
        item: new URL(EXAMPLES_BASE[locale], site).toString(),
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: exampleMeta(catalog, id, locale).h1,
        item: new URL(examplePath(id, locale), site).toString(),
      },
    ],
  }).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}
