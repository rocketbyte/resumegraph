import type { Locale } from './locale.js';

/**
 * The blog, generated from the product's own rulebook.
 *
 * Every article on this site is rendered from `KNOWLEDGE_BASE` in `libs/core` —
 * the same 18 rules, with the same rationales, that `build-guide.ts` renders
 * into the `GUIDE` string injected into every agent call. Nothing here is
 * written as advice and then hoped to be true.
 *
 * That is the whole design. A résumé blog is the easiest thing in the world to
 * fill with plausible, unfalsifiable advice, and a product that promises not to
 * invent a candidate's experience cannot publish invented guidance next to it.
 * Rendering from the rulebook means an article is exactly as valid as the system
 * that acts on it: change a rule and the article changes, delete one and the
 * article loses a section, and an article can never recommend something the
 * writer does not do.
 *
 * What this file adds is the part a rulebook cannot carry: an ordering, a title
 * a person would click, and the Spanish rendering of each rule.
 */

/** A dimension of the rulebook, published as one article. */
export type ArticleKey =
  | 'ats-format'
  | 'sections'
  | 'impact'
  | 'keywords'
  | 'dates-voice'
  | 'length'
  | 'six-seconds';

export interface Article {
  key: ArticleKey;
  /** The rulebook dimension this article renders. */
  dimension: string;
  slug: Record<Locale, string>;
}

/**
 * Ordered by what costs a candidate the most, not by the rulebook's own order.
 * Formatting silently deletes work that was done; a weak summary only wastes a
 * good first line.
 */
export const ARTICLES: readonly Article[] = [
  {
    key: 'ats-format',
    dimension: 'format-ats',
    slug: {
      en: 'ats-safe-resume-format',
      es: 'formato-de-curriculum-para-ats',
    },
  },
  {
    key: 'impact',
    dimension: 'impact-quantification',
    slug: {
      en: 'quantified-resume-bullets',
      es: 'logros-cuantificados-en-el-curriculum',
    },
  },
  {
    key: 'keywords',
    dimension: 'skills-keywords',
    slug: {
      en: 'resume-keywords-from-the-job-posting',
      es: 'palabras-clave-de-la-oferta-en-el-curriculum',
    },
  },
  {
    key: 'six-seconds',
    dimension: 'recruiter-attractiveness',
    slug: {
      en: 'six-second-resume-scan',
      es: 'los-seis-segundos-del-reclutador',
    },
  },
  {
    key: 'sections',
    dimension: 'content-sections',
    slug: { en: 'resume-sections-and-order', es: 'secciones-del-curriculum' },
  },
  {
    key: 'dates-voice',
    dimension: 'dates-tense-voice',
    slug: {
      en: 'resume-dates-tense-and-voice',
      es: 'fechas-tiempo-verbal-y-voz',
    },
  },
  {
    key: 'length',
    dimension: 'length-language',
    slug: {
      en: 'how-long-should-a-resume-be',
      es: 'cuanto-debe-medir-un-curriculum',
    },
  },
];

export interface Source {
  title: string;
  publisher: string;
  url: string;
  year: string;
}

export interface ArticleSection {
  /** An H2. Written as a question or a claim a reader would search for. */
  heading: string;
  paragraphs: readonly string[];
}

export interface ArticleCopy {
  title: string;
  description: string;
  lede: string;
  /**
   * The article itself.
   *
   * Prose, in sections, with the evidence woven in where there is evidence —
   * not a list of rules with a paragraph bolted on. The rules still render
   * verbatim further down the page, because they are the reference and the
   * article is the explanation, and the two jobs want different shapes.
   */
  sections: readonly ArticleSection[];
  outro: string;
  /**
   * The day the article last changed, as an ISO date.
   *
   * A date, not a build timestamp and not the rulebook version. A reader
   * checking whether hiring advice is current wants to know when it was written;
   * a version number answers a question nobody asked. It is also what
   * `datePublished` and `dateModified` are for in the structured data, and those
   * are what a search result shows.
   *
   * Set by hand, so it moves when the writing moves and not when the site is
   * rebuilt — a date that changed on every deploy would claim an update that
   * never happened.
   */
  updated: string;
  /**
   * What the article cites.
   *
   * A test requires them wherever the prose carries a figure or names a study:
   * a statistic with no citation is indistinguishable from one somebody made
   * up, which is precisely the genre this blog exists not to be. Absence is
   * honest where there is nothing worth citing; absence next to a percentage is
   * not, and fails.
   */
  sources?: readonly Source[];
}

/** Index-page framing, per language. */
export const BLOG_COPY: Record<
  Locale,
  {
    title: string;
    description: string;
    lede: string;
    note: string;
    rulesLabel: (n: number) => string;
  }
> = {
  en: {
    title: 'Blog',
    description:
      'The résumé standards Resume Graph writes to in 2026 — every rule the system applies, with the reason it applies it.',
    lede: 'These are not opinions about résumés. They are the rules the product writes to, published from the same file the system reads.',
    note: 'Every article on this page is generated from the rulebook in the product. If a rule changes, the article changes with it — and the résumé the product writes changes too.',
    rulesLabel: (n) => (n === 1 ? '1 rule' : `${n} rules`),
  },
  es: {
    title: 'Blog',
    description:
      'Los estándares de currículum que Resume Graph aplica en 2026: cada regla que usa el sistema, con la razón por la que la usa.',
    lede: 'Esto no son opiniones sobre currículums. Son las reglas con las que escribe el producto, publicadas desde el mismo archivo que lee el sistema.',
    note: 'Cada artículo de esta página se genera desde el manual del producto. Si una regla cambia, el artículo cambia con ella, y el currículum que escribe el producto también.',
    rulesLabel: (n) => (n === 1 ? '1 regla' : `${n} reglas`),
  },
};

import { ARTICLE_EN } from './blog-en.js';
import { ARTICLE_ES } from './blog-es.js';

export const ARTICLE_COPY: Record<Locale, Record<ArticleKey, ArticleCopy>> = {
  en: ARTICLE_EN,
  es: ARTICLE_ES,
};

/**
 * The Spanish rendering of each rule, keyed by the rulebook's own id.
 *
 * Keyed by ID rather than by position so that adding a rule to `libs/core`
 * surfaces as a missing translation — which a test fails on — instead of
 * silently shifting every Spanish rule onto the wrong English one.
 */
export const RULE_ES: Record<string, { statement: string; rationale: string }> =
  {
    'sections-order': {
      statement:
        'Incluye, en este orden: contacto, un titular o resumen opcional, una lista de habilidades agrupada, experiencia en orden cronológico inverso, formación y después certificaciones. Omite objetivos, fotos, datos personales y “referencias a petición”.',
      rationale:
        'Quien revisa busca una estructura conocida; las secciones inesperadas o de relleno cuestan atención y pueden confundir a los lectores automáticos.',
    },
    'summary-tailored': {
      statement:
        'Mantén el resumen en 2-3 líneas que digan el puesto objetivo y la evidencia más fuerte que tienes para él.',
      rationale:
        'El resumen es el espacio más valioso de la página; uno genérico desperdicia la primera lectura.',
    },
    'single-column-ats': {
      statement:
        'Usa una sola columna con encabezados de sección estándar; sin tablas, cuadros de texto, gráficos, iconos ni contenido en encabezados o pies de página.',
      rationale:
        'Los sistemas ATS leen mal o descartan las multicolumnas y los elementos no textuales, y eso empeora el texto plano que acaba viendo quien revisa.',
    },
    'standard-headings': {
      statement:
        'Nombra las secciones con encabezados convencionales (“Experiencia”, “Habilidades”, “Formación”) en lugar de etiquetas creativas.',
      rationale:
        'El ATS usa los encabezados estándar para segmentar el currículum; una etiqueta creativa rompe esa segmentación.',
    },
    'reverse-chronological': {
      statement:
        'Ordena la experiencia y la formación de más reciente a más antigua.',
      rationale:
        'Quien revisa espera el puesto más reciente y relevante primero, dentro de una lectura de seis segundos.',
    },
    'date-format': {
      statement:
        'Escribe las fechas como AAAA-MM y usa “Presente” para el puesto actual; mantén el formato constante.',
      rationale:
        'Un único formato de fecha sin ambigüedad se lee bien y se procesa limpio.',
    },
    'tense-by-role': {
      statement:
        'Escribe los puestos pasados en pasado y el actual en presente.',
      rationale:
        'El tiempo verbal correcto indica cuál es el puesto actual y se lee como un texto cuidado.',
    },
    'no-first-person': {
      statement:
        'No uses pronombres en primera persona; empieza cada línea con un verbo de acción fuerte.',
      rationale:
        'La convención del currículum omite el “yo”; las líneas que empiezan por verbo son más densas y más fáciles de escanear.',
    },
    'length-by-seniority': {
      statement:
        'Una página con menos de diez años de experiencia; dos a partir de ahí. Recorta todo lo que no sostenga el puesto objetivo.',
      rationale:
        'La extensión señala criterio; un currículum demasiado largo entierra la evidencia que importa.',
    },
    'language-consistent': {
      statement:
        'Escribe en un lenguaje profesional conciso y consistente (o en el idioma de la oferta); evita clichés y relleno.',
      rationale:
        'La claridad y la consistencia se leen como competencia; el relleno diluye la señal.',
    },
    'exact-keyword-verbatim': {
      statement:
        'Usa la forma literal de la palabra clave tal como aparece en la oferta, más su expansión una vez, por ejemplo “K8s (Kubernetes)”.',
      rationale:
        'El filtrado sigue comparando cadenas exactas; la expansión cubre a la vez las siglas y el término completo.',
    },
    'no-keyword-stuffing': {
      statement:
        'No satures de palabras clave. Mantén las habilidades como una lista plana agrupada por tipo, sin barras de nivel ni años por habilidad.',
      rationale:
        'Saturar y puntuar habilidades se lee como relleno, y quien revisa lo ignora o lo penaliza.',
    },
    'skills-grounded': {
      statement:
        'Incluye solo habilidades y afirmaciones sustentadas en experiencia real, del currículum original o de tus respuestas. Nunca inventes una empresa, un cargo, una fecha, un título ni una métrica.',
      rationale:
        'Inventar es el fallo capital del producto; una afirmación sin sustento se cae en la entrevista y en las referencias.',
    },
    'quantified-bullets': {
      statement:
        'Escribe cada línea como verbo de acción + qué hiciste + herramienta + resultado cuantificado (alcance, %, latencia, usuarios, ingresos). Evita “responsable de”.',
      rationale:
        'Los resultados cuantificados son la evidencia más fuerte de impacto y permiten comparar candidaturas.',
    },
    'scope-over-adjectives': {
      statement:
        'Demuestra tu nivel con alcance (tamaño del equipo, usuarios, dinero, latencia, disponibilidad), no con adjetivos.',
      rationale:
        'El alcance concreto es verificable y convincente; “senior” o “experto” no lo son.',
    },
    'no-ai-slop-verbs': {
      statement:
        'Evita las marcas de texto generado como “aproveché”, “lideré iniciativas de vanguardia” o “apasionado por”.',
      rationale:
        'Esas frases se leen como generadas o infladas y restan credibilidad.',
    },
    'six-second-scan': {
      statement:
        'Haz que el primer tercio de la página demuestre el puesto objetivo; el titular refleja el título de la oferta.',
      rationale:
        'Quien revisa criba en unos seis segundos; lo alto de la página decide el primer corte.',
    },
    'front-load-relevance': {
      statement:
        'Pon delante la experiencia y las líneas más relevantes para el puesto; mantén una maquetación consistente y fácil de escanear.',
      rationale:
        'Ordenar por relevancia y mantener la consistencia visual empujan a quien revisa hacia el “sí”.',
    },
  };
