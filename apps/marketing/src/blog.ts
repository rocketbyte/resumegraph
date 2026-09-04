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

export interface ArticleCopy {
  title: string;
  description: string;
  lede: string;
  outro: string;
  /**
   * Evidence from outside the product, and the sources it came from.
   *
   * Optional, and absent is the honest default. An article carries context only
   * where a real study says something a candidate would want to know; padding
   * the rest with unsourced assertion is precisely the genre this blog exists
   * not to be.
   *
   * Every article that has `context` must have `sources`, and a test enforces
   * it. A claim about the world with no citation is indistinguishable from one
   * somebody made up — which is the failure this whole product is built around
   * not committing.
   */
  context?: readonly string[];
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

export const ARTICLE_COPY: Record<Locale, Record<ArticleKey, ArticleCopy>> = {
  en: {
    'ats-format': {
      title: 'The formatting that makes a résumé unreadable to software',
      description:
        'Columns, tables and icons are dropped by applicant tracking systems — along with everything inside them. The formatting rules Resume Graph writes to, and why.',
      lede: 'This is the failure that costs the most and shows the least. A two-column résumé looks considered to a person and arrives at the other end with half its content missing, in an order nobody chose.',
      outro:
        'Resume Graph writes to these rules by construction rather than by review: the document it produces is single-column, uses conventional headings, and can be copied out as plain text that survives any parser.',
      context: [
        'The most repeated number in this subject is not real. The claim that applicant tracking systems reject 75% of résumés traces back to a 2012 sales pitch by a company selling résumé optimisation, which published no methodology and went out of business the following year. Jobscan — who sell ATS optimisation, and so have every commercial reason to say otherwise — state it plainly: an ATS rarely rejects anyone automatically, and “the common claim that 75% of applicants are rejected by ATS is simply not true.”',
        'What an ATS actually is, is a search engine over a database of candidates. It does not throw your résumé away; it parses it, stores it, and lets a recruiter search. That distinction is the whole reason formatting matters — nothing rejects you for a two-column layout, but a parser that reads your columns in the wrong order files your experience as gibberish, and gibberish does not come back in anyone’s search.',
        'Ladders’ eye-tracking work found the same thing on the human side: the résumés that lost recruiters’ attention were the ones with cluttered layouts, little white space, and multiple columns. A format that defeats the software tends to defeat the reader too.',
      ],
      sources: [
        {
          title: 'How to Write an ATS Resume That Gets Past the Bots',
          publisher: 'Jobscan',
          url: 'https://www.jobscan.co/blog/ats-resume/',
          year: '2026',
        },
        {
          title: 'Eye-Tracking Study',
          publisher: 'Ladders',
          url: 'https://www.theladders.com/static/images/basicSite/pdfs/TheLadders-EyeTracking-StudyC2.pdf',
          year: '2018',
        },
      ],
    },
    impact: {
      title: 'Why “responsible for” is the weakest line on your résumé',
      description:
        'Duties describe a job. Outcomes describe you. The rules Resume Graph applies to every bullet, and the reason each one exists.',
      lede: 'Two people can hold the same title and write the same bullet. Only one of them says what changed while they held it.',
      outro:
        'This is the part of the rewrite the interview exists to make possible. The product cannot quantify a bullet you have not quantified for it — so where a figure is missing it asks, and where you do not have one it leaves the claim unquantified rather than inventing a number.',
    },
    keywords: {
      title: 'Keywords: use the posting’s words, not your own',
      description:
        'Screening still matches exact strings. The rules on keyword surface forms, expansions, and why stuffing is counterproductive.',
      lede: 'Say “data pipelines” to a posting that says “ETL” and you read as a gap — with the same experience behind you.',
      outro:
        'Resume Graph takes the surface forms out of the posting itself, and will only use a skill it can ground in your résumé or your answers. A keyword you cannot support is reported to you as unmet rather than written in.',
      context: [
        'Keywords matter, but not for the reason they are usually sold. Almost nothing auto-rejects you for missing one. What happens instead is quieter: Jobscan reports that 99.7% of recruiters use filters in their applicant tracking system to find candidates, and a search you do not match is a search you do not appear in. You are not turned down — you are never surfaced.',
        'That is why the surface form matters more than the concept. A recruiter searching “ETL” does not get your “data pipelines” result, however similar the two are to a person reading them. Matching the posting’s own string is not gaming a filter; it is being findable in the one place a recruiter is looking.',
      ],
      sources: [
        {
          title: '500+ Resume Keywords for the ATS',
          publisher: 'Jobscan',
          url: 'https://www.jobscan.co/blog/top-resume-keywords-boost-resume/',
          year: '2026',
        },
      ],
    },
    'six-seconds': {
      title: 'The first six seconds decide the rest',
      description:
        'Recruiters triage before they read. What has to be in the top third of the page, and why relevance ordering matters more than completeness.',
      lede: 'The first pass is not a reading. It is a decision about whether to read.',
      outro:
        'Because the product tailors to one posting at a time, it can order for that posting — which is the one thing a single résumé sent everywhere can never do.',
      context: [
        'The six seconds is a real measurement, not a figure of speech. Ladders ran eye-tracking on recruiters in 2012 and found an average of six seconds on a résumé before a keep-or-discard decision; repeating the study in 2018 with better instrumentation, they measured 7.4 seconds.',
        'What the tracking showed is more useful than the number. Attention went to the current title and company, then the previous one, then across to the dates to check for progression, then down to education — a fixed path, in that order, before anything was read properly. Résumés that held attention had simple layouts, clear headings and visible white space.',
        'Six or seven seconds is not enough to read a page. It is enough to decide whether a page is worth reading, which is a different task and rewards a different document.',
      ],
      sources: [
        {
          title: 'Eye-Tracking Study',
          publisher: 'Ladders',
          url: 'https://www.theladders.com/static/images/basicSite/pdfs/TheLadders-EyeTracking-StudyC2.pdf',
          year: '2018',
        },
        {
          title:
            'Eye tracking study shows recruiters look at resumes for 7 seconds',
          publisher: 'HR Dive',
          url: 'https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/',
          year: '2018',
        },
      ],
    },
    sections: {
      title: 'Which sections belong on a résumé, and in what order',
      description:
        'The conventional section order, what to leave out, and why unexpected sections cost more attention than they earn.',
      lede: 'A reviewer is looking for a shape they recognise. Anything that makes them hunt is spending attention you needed for the content.',
      outro:
        'Every résumé the product writes follows this order, and the summary is rewritten against the specific posting rather than carried over.',
    },
    'dates-voice': {
      title: 'Dates, tense and voice — the details that read as care',
      description:
        'Reverse chronological order, YYYY-MM dates, tense by role, and no first person. Small rules that together signal a carefully written document.',
      lede: 'None of these will win you an interview on their own. Together they are the difference between a document that reads as considered and one that reads as assembled.',
      outro:
        'These are applied mechanically by the product, which is the right place for a rule that is easy to state and easy to forget.',
    },
    length: {
      title: 'How long a résumé should be, and what to cut',
      description:
        'One page or two, decided by experience rather than by how much you have to say — and the rule for deciding what goes.',
      lede: 'Length is not a formatting decision. It is the most visible evidence of judgement on the page.',
      outro:
        'Tailoring makes the cut decidable: with a specific posting in hand, “does this support the target role” has an answer, which is exactly what a general-purpose résumé lacks.',
      context: [
        'This is the one place where the strongest available evidence does not simply agree with the rule above, and it is worth saying so. ResumeGo ran a hiring simulation with 482 recruiters and hiring managers across 7,712 résumé choices. Participants were 2.3 times as likely to prefer a two-page résumé over a one-page one — and 1.4 times as likely even for entry-level roles. They also spent about four minutes on a two-page résumé against two and a half on a one-pager.',
        'The rule the product applies is more conservative than that finding: one page under ten years of experience, two beyond. Both can be defensible — a simulation asks a recruiter to choose between résumés rather than triage a stack of three hundred, and the six-second scan is a real constraint a simulation does not reproduce. But the evidence leans toward two pages more often than the rule allows, and a reader deciding what to cut deserves to know that rather than be told the question is settled.',
      ],
      sources: [
        {
          title: 'Settling the Debate: One or Two Page Resumes',
          publisher: 'ResumeGo',
          url: 'https://www.resumego.net/research/one-or-two-page-resumes/',
          year: '2018',
        },
        {
          title: 'Hiring managers prefer candidates with two-page resumes',
          publisher: 'CNBC',
          url: 'https://www.cnbc.com/2018/12/19/resumego-hiring-managers-prefer-candidates-with-two-page-resumes.html',
          year: '2018',
        },
      ],
    },
  },
  es: {
    'ats-format': {
      title: 'El formato que vuelve tu currículum ilegible para el software',
      description:
        'Los sistemas ATS descartan columnas, tablas e iconos, y con ellos todo lo que pusiste dentro. Las reglas de formato que aplica Resume Graph, y por qué.',
      lede: 'Este es el fallo que más cuesta y menos se nota. Un currículum a dos columnas parece cuidado para una persona y llega al otro lado con la mitad del contenido perdido, en un orden que nadie eligió.',
      outro:
        'Resume Graph cumple estas reglas por construcción, no por revisión: el documento que produce es de una sola columna, usa encabezados convencionales y se puede copiar como texto plano que sobrevive a cualquier lector automático.',
      context: [
        'El dato más repetido sobre este tema no es real. La afirmación de que los sistemas ATS rechazan el 75 % de los currículums viene de un argumento de venta de 2012 de una empresa que vendía optimización de currículums, que nunca publicó metodología y cerró al año siguiente. Jobscan —que vende optimización para ATS, y por tanto tendría todos los motivos comerciales para decir lo contrario— lo dice sin rodeos: un ATS casi nunca rechaza a nadie de forma automática, y “la afirmación habitual de que el 75 % de las candidaturas son rechazadas por el ATS sencillamente no es cierta”.',
        'Lo que un ATS es en realidad es un buscador sobre una base de datos de candidaturas. No tira tu currículum: lo procesa, lo guarda y deja que quien recluta busque. Esa distinción es justo la razón por la que el formato importa. Nada te rechaza por usar dos columnas, pero un lector automático que lee tus columnas en el orden equivocado archiva tu experiencia como texto sin sentido, y el texto sin sentido no aparece en la búsqueda de nadie.',
        'El estudio de seguimiento ocular de Ladders encontró lo mismo del lado humano: los currículums que perdían la atención de quien recluta eran los de maquetación recargada, poco espacio en blanco y varias columnas. Un formato que derrota al software suele derrotar también a la persona.',
      ],
      sources: [
        {
          title: 'How to Write an ATS Resume That Gets Past the Bots',
          publisher: 'Jobscan',
          url: 'https://www.jobscan.co/blog/ats-resume/',
          year: '2026',
        },
        {
          title: 'Eye-Tracking Study',
          publisher: 'Ladders',
          url: 'https://www.theladders.com/static/images/basicSite/pdfs/TheLadders-EyeTracking-StudyC2.pdf',
          year: '2018',
        },
      ],
    },
    impact: {
      title: 'Por qué “responsable de” es la línea más débil de tu currículum',
      description:
        'Las funciones describen un puesto. Los resultados te describen a ti. Las reglas que Resume Graph aplica a cada línea, y la razón de cada una.',
      lede: 'Dos personas pueden tener el mismo cargo y escribir la misma línea. Solo una de las dos dice qué cambió mientras lo tuvo.',
      outro:
        'Esta es la parte de la reescritura que hacen posible las preguntas. El producto no puede cuantificar una línea que tú no le has cuantificado: donde falta una cifra, pregunta, y donde no la tienes, deja la afirmación sin cuantificar en lugar de inventarse un número.',
    },
    keywords: {
      title: 'Palabras clave: usa las de la oferta, no las tuyas',
      description:
        'El filtrado sigue comparando cadenas exactas. Las reglas sobre la forma literal de las palabras clave, sus expansiones, y por qué saturar es contraproducente.',
      lede: 'Escribe “pipelines de datos” donde la oferta dice “ETL” y apareces como un hueco, con la misma experiencia detrás.',
      outro:
        'Resume Graph toma las formas literales de la propia oferta y solo usa una habilidad que pueda sustentar en tu currículum o en tus respuestas. Una palabra clave que no puedes sustentar se te informa como no cubierta en lugar de escribirse.',
      context: [
        'Las palabras clave importan, pero no por la razón con la que suelen venderse. Casi nada te descarta automáticamente por que te falte una. Lo que pasa es más silencioso: Jobscan informa de que el 99,7 % de quienes reclutan usan filtros en su ATS para encontrar candidaturas, y una búsqueda que no coincides es una búsqueda en la que no apareces. No te rechazan: nunca te ven.',
        'Por eso importa más la forma literal que el concepto. Quien busca “ETL” no obtiene tu resultado de “pipelines de datos”, por parecidos que sean para una persona que los lee. Usar la cadena exacta de la oferta no es hacer trampa al filtro; es ser encontrable en el único sitio donde están buscando.',
      ],
      sources: [
        {
          title: '500+ Resume Keywords for the ATS',
          publisher: 'Jobscan',
          url: 'https://www.jobscan.co/blog/top-resume-keywords-boost-resume/',
          year: '2026',
        },
      ],
    },
    'six-seconds': {
      title: 'Los primeros seis segundos deciden el resto',
      description:
        'Los reclutadores criban antes de leer. Qué tiene que estar en el primer tercio de la página y por qué el orden por relevancia importa más que la exhaustividad.',
      lede: 'La primera pasada no es una lectura. Es la decisión de si va a haber una.',
      outro:
        'Como el producto adapta a una oferta concreta, puede ordenar para esa oferta, que es justo lo que un currículum único enviado a todas partes nunca puede hacer.',
      context: [
        'Los seis segundos son una medición real, no una forma de hablar. Ladders hizo seguimiento ocular a personas que reclutan en 2012 y midió una media de seis segundos por currículum antes de decidir si lo conservaban; al repetir el estudio en 2018 con mejor instrumental, midió 7,4 segundos.',
        'Lo que mostró el seguimiento es más útil que el número. La atención iba al cargo y la empresa actuales, luego a los anteriores, después a la derecha a las fechas para comprobar la progresión, y por último abajo a la formación: un recorrido fijo, en ese orden, antes de leer nada de verdad. Los currículums que retenían la atención tenían maquetación simple, encabezados claros y espacio en blanco visible.',
        'Seis o siete segundos no dan para leer una página. Dan para decidir si esa página merece leerse, que es otra tarea y premia a otro documento.',
      ],
      sources: [
        {
          title: 'Eye-Tracking Study',
          publisher: 'Ladders',
          url: 'https://www.theladders.com/static/images/basicSite/pdfs/TheLadders-EyeTracking-StudyC2.pdf',
          year: '2018',
        },
        {
          title:
            'Eye tracking study shows recruiters look at resumes for 7 seconds',
          publisher: 'HR Dive',
          url: 'https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/',
          year: '2018',
        },
      ],
    },
    sections: {
      title: 'Qué secciones lleva un currículum, y en qué orden',
      description:
        'El orden convencional de secciones, qué dejar fuera y por qué las secciones inesperadas cuestan más atención de la que aportan.',
      lede: 'Quien revisa busca una forma que reconoce. Todo lo que le obliga a buscar gasta la atención que necesitabas para el contenido.',
      outro:
        'Todos los currículums que escribe el producto siguen este orden, y el resumen se reescribe para la oferta concreta en lugar de arrastrarse igual.',
    },
    'dates-voice': {
      title:
        'Fechas, tiempo verbal y voz: los detalles que se leen como cuidado',
      description:
        'Orden cronológico inverso, fechas AAAA-MM, tiempo verbal por puesto y nada de primera persona. Reglas pequeñas que juntas señalan un documento bien escrito.',
      lede: 'Ninguna de estas te va a conseguir una entrevista por sí sola. Juntas son la diferencia entre un documento que se lee como pensado y uno que se lee como montado.',
      outro:
        'El producto las aplica de forma mecánica, que es el lugar correcto para una regla fácil de enunciar y fácil de olvidar.',
    },
    length: {
      title: 'Cuánto debe medir un currículum, y qué recortar',
      description:
        'Una página o dos, según la experiencia y no según lo mucho que tengas que contar, y la regla para decidir qué sobra.',
      lede: 'La extensión no es una decisión de formato. Es la prueba más visible de criterio que hay en la página.',
      outro:
        'Adaptar hace que el recorte se pueda decidir: con una oferta concreta delante, “¿esto sostiene el puesto objetivo?” tiene respuesta, que es exactamente lo que le falta a un currículum genérico.',
      context: [
        'Este es el único punto donde la mejor evidencia disponible no coincide sin más con la regla de arriba, y conviene decirlo. ResumeGo hizo una simulación de contratación con 482 personas de selección sobre 7.712 elecciones de currículum. Preferían un currículum de dos páginas 2,3 veces más que uno de una sola, y 1,4 veces más incluso para puestos de entrada. También dedicaban unos cuatro minutos a uno de dos páginas frente a dos y medio a uno de una.',
        'La regla que aplica el producto es más conservadora que ese hallazgo: una página con menos de diez años de experiencia, dos a partir de ahí. Ambas posturas son defendibles: una simulación pide elegir entre currículums, no cribar un montón de trescientos, y los seis segundos de la primera pasada son una restricción real que la simulación no reproduce. Pero la evidencia se inclina hacia las dos páginas más a menudo de lo que permite la regla, y quien está decidiendo qué recortar merece saberlo en lugar de que le digan que la cuestión está zanjada.',
      ],
      sources: [
        {
          title: 'Settling the Debate: One or Two Page Resumes',
          publisher: 'ResumeGo',
          url: 'https://www.resumego.net/research/one-or-two-page-resumes/',
          year: '2018',
        },
        {
          title: 'Hiring managers prefer candidates with two-page resumes',
          publisher: 'CNBC',
          url: 'https://www.cnbc.com/2018/12/19/resumego-hiring-managers-prefer-candidates-with-two-page-resumes.html',
          year: '2018',
        },
      ],
    },
  },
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
