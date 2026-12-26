import type { Locale } from './locale.js';

/**
 * The blog, generated from the product's own rulebook.
 *
 * Every article on this site is rendered from `KNOWLEDGE_BASE` in `libs/core` —
 * the same 18 rules, with the same rationales, that `build-guide.ts` renders
 * into the `GUIDE` string injected into every agent call. Nothing here is
 * written as advice and then hoped to be true.
 *
 * That is the whole design. A resume blog is the easiest thing in the world to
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
  /*
   * The two articles a reader of this one should go to next. Chosen by topic,
   * so an article is never a dead end: before this, each linked only back to
   * the index.
   */
  related: readonly [ArticleKey, ArticleKey];
}

/**
 * Ordered by what costs a candidate the most, not by the rulebook's own order.
 * Formatting silently deletes work that was done; a weak summary only wastes a
 * good first line.
 */
export const ARTICLES: readonly Article[] = [
  {
    key: 'ats-format',
    related: ['sections', 'six-seconds'],
    dimension: 'format-ats',
    slug: {
      en: 'ats-safe-resume-format',
      es: 'formato-de-curriculum-para-ats',
    },
  },
  {
    key: 'impact',
    related: ['keywords', 'six-seconds'],
    dimension: 'impact-quantification',
    slug: {
      en: 'quantified-resume-bullets',
      es: 'logros-cuantificados-en-el-curriculum',
    },
  },
  {
    key: 'keywords',
    related: ['impact', 'ats-format'],
    dimension: 'skills-keywords',
    slug: {
      en: 'resume-keywords-from-the-job-posting',
      es: 'palabras-clave-de-la-oferta-en-el-curriculum',
    },
  },
  {
    key: 'six-seconds',
    related: ['impact', 'length'],
    dimension: 'recruiter-attractiveness',
    slug: {
      en: 'six-second-resume-scan',
      es: 'los-seis-segundos-del-reclutador',
    },
  },
  {
    key: 'sections',
    related: ['ats-format', 'dates-voice'],
    dimension: 'content-sections',
    slug: { en: 'resume-sections-and-order', es: 'secciones-del-curriculum' },
  },
  {
    key: 'dates-voice',
    related: ['sections', 'impact'],
    dimension: 'dates-tense-voice',
    slug: {
      en: 'resume-dates-tense-and-voice',
      es: 'fechas-tiempo-verbal-y-voz',
    },
  },
  {
    key: 'length',
    related: ['six-seconds', 'sections'],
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
    rulesLabel: (n: number) => string;
    keepReading: string;
    /* The cover letter guide, offered beside the related articles. */
    guide: { title: string; description: string };
    cta: string;
  }
> = {
  en: {
    title: 'Blog',
    description:
      'Practical guides to writing a resume that works in 2026 — formatting, keywords, impact, length, and what recruiters actually look at.',
    lede: 'Short, practical guides to the things that decide whether your resume gets read — written from the standards we apply to every resume we produce.',
    rulesLabel: (n) => (n === 1 ? '1 rule' : `${n} rules`),
    keepReading: 'Keep reading',
    guide: {
      title: 'How to write a cover letter',
      description:
        'The anatomy of a strong letter, three shapes that work, openings for every career and full examples.',
    },
    cta: 'See how Resume Graph tailors your resume to a job description',
  },
  es: {
    title: 'Blog',
    description:
      'Guías prácticas para escribir un currículum que funcione en 2026: formato, palabras clave, logros, extensión y qué mira de verdad quien recluta.',
    lede: 'Guías breves y prácticas sobre lo que decide si tu currículum se lee — escritas a partir de los estándares que aplicamos a cada currículum que producimos.',
    rulesLabel: (n) => (n === 1 ? '1 regla' : `${n} reglas`),
    keepReading: 'Sigue leyendo',
    guide: {
      title: 'Cómo escribir una carta de presentación',
      description:
        'La anatomía de una buena carta, tres formas que funcionan, inicios para cada profesión y ejemplos completos.',
    },
    cta: 'Mira cómo Resume Graph adapta tu currículum a cada oferta',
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
        'Escribe el resumen en dos a cuatro frases (35-60 palabras): (1) quién eres profesionalmente y en qué entorno, con años de experiencia solo si tu currículum los indica; (2) las dos o tres pruebas más fuertes para los requisitos imprescindibles, y la licencia que exija el puesto; (3) si cambias de sector, qué te llevas contigo. Dilo con otras palabras: las viñetas están justo debajo, así que no copies ninguna. Sin primera persona, sin “busco” y sin listas de habilidades blandas sin evidencia.',
      rationale:
        'El resumen es lo primero que se lee; uno estructurado y concreto le dice a quien revisa en segundos por qué encajas en este puesto.',
    },
    'strengths-only': {
      statement:
        'Cuenta lo que hiciste, nunca lo que te falta: ni habilidades que no tienes, ni áreas de mejora, ni “sin personas a cargo”, ni quién revisaba tu trabajo. Omite el límite y deja la afirmación en su tamaño real: quien forma a dos compañeros “forma a dos compañeros”, no los “dirige”.',
      rationale:
        'Un currículum tiene segundos para mostrar que encajas; un límite por el que nadie preguntó los gasta en un motivo para decir que no.',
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
    'plain-language': {
      statement:
        'Escribe como una persona, no como un folleto: palabras sencillas, una idea por línea, frases cortas. Usa un término técnico solo donde la oferta lo usa o el campo lo exige, y desarrolla cada sigla una vez.',
      rationale:
        'Quien revisa lee en diagonal; la jerga frena la lectura y suena a texto generado.',
    },
    'bullet-budget': {
      statement:
        'Dale a cada puesto solo las líneas que se gana, como máximo: 6 para el puesto actual o más reciente, 5 para el anterior, 4 para otros puestos de los últimos 10 años y 2 para los que terminaron antes. Nunca rellenes para llegar a una cifra.',
      rationale:
        'El espacio sigue a la relevancia y a la actualidad; un puesto antiguo con seis líneas empuja fuera de la primera página la evidencia que importa.',
    },
    'cut-irrelevant': {
      statement:
        'Une las líneas que dicen lo mismo y recorta las que no sostienen el puesto objetivo cuando el puesto ya tiene suficientes relevantes. Conserva una línea menos relevante solo si muestra un alcance o un resultado que ninguna otra muestra. Mantén cada puesto, con su empresa, cargo y fechas.',
      rationale:
        'Cada línea compite por una lectura de seis segundos; quitar puestos abriría huecos por los que te preguntarían.',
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
        'No satures de palabras clave. Mantén las habilidades como una lista plana agrupada por tipo, sin barras de nivel ni años por habilidad. Pon cada habilidad una sola vez, como habilidad y no como frase de la oferta, y las certificaciones solo en su sección.',
      rationale:
        'Saturar y puntuar habilidades se lee como relleno, y quien revisa lo ignora o lo penaliza.',
    },
    'keyword-placement': {
      statement:
        'Pon cada palabra clave imprescindible donde está demostrada: en una línea del puesto donde ocurrió y en la lista de habilidades. El resumen lleva las dos o tres que más importan. Nunca incluyas una palabra clave que el currículum o tus respuestas no respalden.',
      rationale:
        'Una palabra clave respaldada por una línea pasa tanto el filtro ATS como a la persona que lee esa línea.',
    },
    'skills-grounded': {
      statement:
        'Incluye solo habilidades y afirmaciones sustentadas en experiencia real, del currículum original o de tus respuestas. Nunca inventes una empresa, un cargo, una fecha, un título ni una métrica.',
      rationale:
        'Inventar es el fallo capital del producto; una afirmación sin sustento se cae en la entrevista y en las referencias.',
    },
    'quantified-bullets': {
      statement:
        'Escribe cada línea como verbo de acción + qué hiciste + herramienta + resultado, cuantificado cuando diste una cifra (alcance, %, latencia, usuarios, ingresos). Evita “responsable de”.',
      rationale:
        'Los resultados cuantificados son la evidencia más fuerte de impacto y permiten comparar candidaturas.',
    },
    'scope-over-adjectives': {
      statement:
        'Demuestra tu nivel con alcance (tamaño del equipo, usuarios, dinero, latencia, disponibilidad), no con adjetivos.',
      rationale:
        'El alcance concreto es verificable y convincente; “senior” o “experto” no lo son.',
    },
    'sourced-figures': {
      statement:
        'Usa solo las cifras que dice el currículum o que diste tú, tal como las diste; nunca las redondees, derives ni estimes. Si no hay cifra, muestra el alcance o el resultado con palabras.',
      rationale:
        'Un número inventado o derivado es la afirmación más fácil de desmontar en una entrevista.',
    },
    'no-ai-slop-verbs': {
      statement:
        'Evita las frases que suenan infladas o generadas, como “aproveché”, “lideré iniciativas de vanguardia”, “orientado a resultados”, “sinergias” o “apasionado por”. Di qué hiciste en su lugar.',
      rationale:
        'Esas frases se leen como generadas o infladas y restan credibilidad.',
    },
    'six-second-scan': {
      statement:
        'Haz que el primer tercio de la página demuestre que encajas en el puesto objetivo. El titular es el puesto que tienes o tuviste por último, tal como figura en tu currículum, seguido de las dos o tres fortalezas demostradas que pide la oferta; nunca el título de la oferta si no lo has tenido. Si cambias de sector, nombra el cambio después del puesto: “Profesora de ciencias en transición a formación de clientes”.',
      rationale:
        'Quien revisa criba en unos seis segundos; lo alto de la página decide el primer corte.',
    },
    'front-load-relevance': {
      statement:
        'Dentro de cada puesto, ordena las líneas por relevancia para la oferta: primero la prueba más fuerte de un requisito imprescindible y el contexto al final. Mantén una maquetación consistente y fácil de escanear.',
      rationale:
        'Ordenar por relevancia y mantener la consistencia visual empujan a quien revisa hacia el “sí”.',
    },
    'field-expertise': {
      statement:
        'Escribe como experto del campo objetivo: describe los resultados con las medidas con que ese campo juzga a las personas (por ejemplo, tiempo de cierre y hallazgos de auditoría en contabilidad, cumplimiento de cuota en ventas, latencia y disponibilidad en ingeniería) y usa su vocabulario donde tu experiencia lo respalde.',
      rationale:
        'Quien recluta en el campo reconoce sus medidas al instante; una redacción genérica esconde experiencia relevante.',
    },
  };
