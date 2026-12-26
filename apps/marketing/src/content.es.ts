import type { SiteCopy } from './locale.js';
import {
  CHROME_EXTENSION_URL,
  HERO_VIDEO,
  type FaqEntry,
  type FaqFigures,
} from './content.js';
import { PREVIEWS_ES } from './gallery/previews.es.js';

/**
 * The Spanish site.
 *
 * Written, not translated word-for-word. "Recruiter-grade matching" has no
 * literal Spanish equivalent that a reader would say out loud, and a page that
 * reads as a translation reads as a product that was not built for you. The
 * argument, the order and the honesty are identical; the sentences are Spanish
 * sentences.
 *
 * Neutral Latin American Spanish, and `tú` rather than `usted` — the audience is
 * people looking for work, and the English page addresses them directly too.
 * "Currículum" over "CV" or "resumé": it is the word that carries across the
 * whole region.
 *
 * The same copy rule binds this file as binds the English one: every claim must
 * be something the product does. No testimonials, no customers, no counts.
 */

function esFaq({ freeLimit, proLimit, safety }: FaqFigures): FaqEntry[] {
  const allowance =
    freeLimit === 1
      ? 'un currículum adaptado o una carta de presentación'
      : `${freeLimit} currículums adaptados o cartas de presentación`;
  return [
    {
      q: '¿En qué se diferencia de pedirle a un chatbot que reescriba mi currículum?',
      a: 'Un chatbot solo ve lo que le pegas y no sabe qué busca el puesto. Resume Graph primero lee la oferta y luego te hace unas preguntas cortas sobre tu trabajo, como las que haría un buen reclutador. Tu nuevo currículum se escribe a partir de tu currículum y de tus respuestas, así que sigue siendo concreto y fiel a ti.',
    },
    {
      q: '¿Quién escribe mi currículum?',
      a: 'Un modelo de IA escribe el primer borrador, usando solo tu currículum y tus respuestas. Si la oferta pide algo que no has mostrado, te lo indica en lugar de escribirlo. Tú lees y editas todo antes de enviarlo.',
    },
    {
      q: '¿Notará el reclutador que lo escribió una IA?',
      a: 'Suena a ti, porque se construye con tu currículum y tus respuestas, con tus palabras y según las convenciones que esperan los reclutadores. Revisas y editas cada línea antes de enviarlo.',
    },
    {
      q: '¿Cuánto tarda un currículum adaptado?',
      a: 'Unos diez minutos. Casi todo ese tiempo lo pasas respondiendo unas preguntas cortas, en una o dos frases cada una. Leer la oferta y escribir el currículum toma menos de dos minutos.',
    },
    {
      q: '¿El software de selección puede leerlo?',
      a: 'Sí. Muchas empresas usan un sistema de seguimiento de candidatos (ATS) para recibir y buscar currículums. Todas las plantillas usan un diseño que estos sistemas leen bien: un orden de lectura claro, nombres de sección habituales y fechas sencillas. Cuando encajan con tu experiencia, usa las mismas palabras de la oferta. También puedes copiar tu currículum como texto plano.',
    },
    {
      q: '¿Qué pasa con mi currículum y mis respuestas?',
      a: 'Se guardan de forma privada en tu cuenta y solo se usan para crear tus propios currículums y cartas de presentación. Nunca se comparten, nunca se venden y nunca se usan para entrenar modelos de IA. Puedes eliminarlos cuando quieras.',
    },
    {
      q: '¿Necesito tarjeta para empezar?',
      a: `No. El plan gratuito te da ${allowance} para usar cuando quieras. Sin tarjeta y sin cuenta regresiva.`,
    },
    {
      q: '¿Qué significa “ilimitado” en Pro?',
      a: `Significa sin límite mensual. En Pro incluye las cartas de presentación, las traducciones de currículum, las incorporaciones a tu perfil profesional, las evaluaciones de habilidades y las descargas. Para evitar el uso automatizado, hay límites diarios de seguridad: ${safety.cover_letter} cartas de presentación, ${safety.feature} traducciones, ${safety.feature} incorporaciones a tu perfil profesional y ${safety.assessment} evaluaciones. También puedes volver a escribir currículums hasta ${safety.rewrite} veces al día. Las descargas, y las solicitudes repetidas muy rápido de cualquier tipo, tienen un límite por hora. Es mucho más de lo que necesita una búsqueda de empleo.`,
    },
    {
      q: `¿Qué pasa si uso los ${proLimit} currículums del mes?`,
      a: `Tus ${proLimit} currículums adaptados vuelven el primer día del mes siguiente. Mientras tanto, todo lo demás sigue funcionando: las cartas de presentación, las traducciones, tu perfil profesional, las evaluaciones y las descargas. Si necesitas más currículums antes, puedes comprarlos con Pago por uso, y cada uno incluye su carta de presentación.`,
    },
    {
      q: 'Estoy sin trabajo y ahora no puedo pagar. ¿Puedo usarlo igualmente?',
      a: 'Sí. Con nuestro Programa De Vuelta al Trabajo, Resume Graph es gratis para quienes están sin trabajo y pasando por un momento difícil: Pro hasta que encuentres tu próximo empleo, renovado en cada periodo con solo volver a escribirnos. Escribe a backtowork@resumegraph.io con el correo de tu cuenta y una explicación de tu situación. Una persona de nuestro equipo se pondrá en contacto contigo para darte acceso o resolver cualquier consulta.',
    },
    {
      q: '¿Cuántas preguntas me va a hacer?',
      a: 'Solo las que necesita: una por cada cosa que pide la oferta y tu currículum todavía no muestra. Si tu currículum ya se acerca mucho, te pregunta muy poco. No hay nada que preparar: responde con tus propias palabras.',
    },
    {
      q: '¿Puedo solo crear y editar un currículum, sin adaptarlo?',
      a: 'Sí. Todas las plantillas y la edición ilimitada están en todos los planes, también en el gratuito, y siempre puedes copiar tu currículum como texto plano. También puedes descargar el currículum con diseño; en el plan gratuito, el archivo lleva una marca de agua de Resume Graph. Adaptar tu currículum a una oferta es donde Resume Graph más te ayuda.',
    },
    {
      q: '¿También escribe la carta de presentación?',
      a: 'Sí. Se escribe a partir de tu currículum adaptado y de las mismas respuestas, para que la carta y el currículum cuenten la misma historia.',
    },
    {
      q: '¿Puedo llevar aquí el seguimiento de mis postulaciones?',
      a: 'Sí, y es gratis en todos los planes. Cada postulación va a un tablero que mueves de enviada a entrevista y a oferta. Agrega las rondas de entrevista con su zona horaria y su enlace, crea recordatorios para dar seguimiento y deja vinculados el currículum y la carta que enviaste. Puedes descargarlo todo como hoja de cálculo cuando quieras.',
    },
    {
      q: '¿Hay una extensión de Chrome?',
      a: 'Sí, Resume Graph para Chrome, gratis para instalar. Guarda cualquier oferta en tu seguimiento con un clic, haz clic derecho en una descripción para adaptar tu currículum a ella y rellena solicitudes con tus datos y el currículum adecuado adjunto. Tú revisas cada respuesta y pulsas Enviar. Guardar y rellenar son gratis; cada currículum adaptado usa uno de tu plan. Funciona en Chrome, Edge, Brave y Arc.',
    },
  ];
}

/**
 * The plan catalog's sentences, in Spanish. Keyed by the English sentence with
 * a leading figure written as `{n}`, so an allowance change in the catalog needs
 * no edit here. The same wording the app's Spanish plans page uses.
 */
const PLAN_LINES_ES: Record<string, string> = {
  '1 matched resume or cover letter each month':
    '1 currículum adaptado o carta de presentación al mes',
  '1 matched resume or cover letter, yours to use any time':
    '1 currículum adaptado o carta de presentación, para usar cuando quieras',
  '{n} matched resumes or cover letters, yours to use any time':
    '{n} currículums adaptados o cartas de presentación, para usar cuando quieras',
  '{n} matched resumes or cover letters each month':
    '{n} currículums adaptados o cartas de presentación al mes',
  'A coach on every resume, to help you show the experience the job asks for':
    'Un coach en cada currículum, para ayudarte a mostrar la experiencia que pide la oferta',
  'A match report: what the job asks for, and what your resume already shows':
    'Un informe de coincidencia: lo que pide la oferta y lo que tu currículum ya muestra',
  'Track every application, interview and reminder, free':
    'Organiza postulaciones, entrevistas y recordatorios, gratis',
  'Your career profile, with your whole work history in one place':
    'Tu perfil profesional, con toda tu trayectoria en un solo lugar',
  'Every resume template, with unlimited edits':
    'Todas las plantillas de currículum, con ediciones ilimitadas',
  '{n} matched resumes each month': '{n} currículums adaptados al mes',
  'Unlimited cover letters': 'Cartas de presentación ilimitadas',
  'Unlimited resume translations': 'Traducciones de currículum ilimitadas',
  'Unlimited additions to your career profile':
    'Incorporaciones ilimitadas a tu perfil profesional',
  'Unlimited downloads of your designed resumes and cover letters, with no watermark':
    'Descargas ilimitadas de tus currículums y cartas con diseño, sin marca de agua',
  '{n} resume translations each month': '{n} traducciones de currículum al mes',
  '{n} skills assessments, yours to use any time':
    '{n} evaluaciones de habilidades, para usar cuando quieras',
  'Unlimited skills assessments': 'Evaluaciones de habilidades ilimitadas',
  '{n} resume translations, yours to use any time':
    '{n} traducciones de currículum, para usar cuando quieras',
  'Export your designed resume and cover letters, ready to print':
    'Exporta tu currículum diseñado y tus cartas de presentación, listos para imprimir',
  'Copy or download your resume as ATS-safe plain text':
    'Copia o descarga tu currículum como texto plano apto para ATS',
  'One matched resume and its cover letter, per credit':
    'Un currículum adaptado y su carta de presentación, por crédito',
  'Used only after your plan allowance runs out':
    'Se usan solo cuando se agota la asignación de tu plan',
  'Never expires': 'No vencen nunca',
};

export const ES: SiteCopy = {
  lang: 'es',
  tagline:
    'Un currículum adaptado a cada oferta, con la mirada de un reclutador.',
  description:
    'Resume Graph te ayuda a adaptar tu currículum a cada oferta. Lee la oferta como lo haría un reclutador, te hace unas preguntas sencillas sobre tu trabajo y te ayuda a escribir un currículum que encaja con el puesto: claro, fiel a ti y fácil de leer para el software de selección.',
  faqEntries: esFaq,
  features: (languages) => [
    'Adapta tu currículum a la descripción de la oferta',
    'Lee cada requisito y muestra qué cubre ya tu currículum',
    'Te hace unas preguntas cortas sobre tu trabajo',
    'Plantillas de currículum aptas para ATS',
    'Cartas de presentación a partir de tu currículum adaptado',
    `Traducción a ${languages} idiomas`,
    'Un perfil profesional con toda tu trayectoria',
    'Seguimiento de postulaciones gratis, con calendario de entrevistas y recordatorios',
    'Exportación a PDF',
  ],
  problemLabels: {
    yours: 'Escribiste',
    posting: 'La oferta dice',
    jumbled: 'Una tabla, como puede leerla el software',
    clean: 'Una columna',
  },
  problem: [
    {
      title: 'Cada oferta usa sus propias palabras',
      body: 'Escribiste “reportes de fin de mes”. La oferta dice “cierre mensual”. Es la misma experiencia, pero una búsqueda rápida puede no encontrarte.',
      words: ['reportes de fin de mes', 'cierre mensual'],
      read: 'keywords',
    },
    {
      title: 'Tu mejor trabajo queda escondido',
      body: 'Los resultados que lograste y lo que estuvo a tu cargo muchas veces no llegan a la página. Un currículum general no puede mostrarlos para cada puesto.',
      example: true,
      read: 'impact',
    },
    {
      title: 'Algunos diseños son difíciles de leer para el software',
      body: 'Las tablas, los iconos y los cuadros de texto pueden desordenarse cuando un sistema de selección lee tu archivo. Tus datos pueden no llegar completos.',
      parse: {
        jumbled: 'Contador sénior 2021 Harbor Pine Actual CPAs Boston',
        clean: 'Contador sénior · Harbor & Pine CPAs · 2021–Actual',
      },
      read: 'ats-format',
    },
  ],
  comparison: {
    caption: 'Cómo se compara',
    cols: ['Resume Graph', 'Un chatbot', 'A mano'],
    rows: [
      [
        'Lee cada requisito de la oferta',
        'Sí, uno por uno',
        'Si se lo pides',
        'Tú, en cada oferta',
      ],
      [
        'Pregunta por el trabajo detrás de tu currículum',
        'Solo donde hace falta',
        'No',
        'Nadie a quien preguntar',
      ],
      [
        'Cada línea basada en tu propia experiencia',
        'Sí: tu currículum y tus respuestas',
        'No siempre',
        'Sí',
      ],
      [
        'Un diseño que el software de selección puede leer',
        'Todas las plantillas',
        'Solo texto plano',
        'Depende de tu archivo',
      ],
      [
        'Te dice lo que aún falta',
        'Sí, en cada currículum',
        'No',
        'Solo si lo revisas',
      ],
      ['Tiempo por postulación', 'Unos diez minutos', 'Variable', 'Horas'],
      [
        'Guarda tu trayectoria en un solo lugar',
        'Perfil profesional, en el plan gratuito',
        'No',
        'Tus propios archivos',
      ],
    ],
  },
  careerProfile: {
    points: [
      {
        title: 'Se arma solo.',
        body: 'Tu primer currículum adaptado inicia tu perfil profesional. Suma currículums anteriores y todo queda reunido en un solo lugar.',
      },
      {
        title: 'Tú eliges qué guardar.',
        body: 'Después de cada currículum, te ofrece guardar lo que contaste sobre tu trabajo. Tú decides qué se queda.',
      },
      {
        title: 'Gratis, y tuyo.',
        body: 'Tu perfil profesional está en el plan gratuito. Se guarda hasta que lo elimines, y puedes hacerlo cuando quieras.',
      },
    ],
    mock: {
      title: 'Perfil profesional',
      meta: '3 currículums · 12 respuestas',
      roles: [
        {
          role: 'Contador sénior',
          org: 'Grupo Alameda',
          source: 'De tus respuestas',
        },
        {
          role: 'Contador',
          org: 'Ferrer & Soto Auditores',
          source: 'Currículum, 2021',
        },
        {
          role: 'Auxiliar contable',
          org: 'Casa Robles',
          source: 'Currículum, 2018',
        },
      ],
      next: 'Siguiente postulación',
      start: 'Empieza desde tu perfil profesional',
    },
  },
  menu: {
    label: 'Principal',
    open: 'Abrir menú',
    close: 'Cerrar menú',
    pricing: { text: 'Precios', href: '/es?from=menu#precios' },
    groups: [
      {
        id: 'product',
        title: 'Producto',
        items: [
          {
            icon: 'resume',
            text: 'Creador de currículum',
            body: 'Pega una oferta y recibe un currículum hecho para ella, escrito solo con tu experiencia real.',
            href: '%APP_URL%/try/tailor?from=menu',
          },
          {
            icon: 'board',
            text: 'Seguimiento de postulaciones',
            body: 'Ten cada postulación en un tablero gratis, desde el primer envío hasta la oferta aceptada.',
            href: '/es/seguimiento-de-postulaciones',
          },
          {
            icon: 'calendar',
            text: 'Calendario de búsqueda',
            body: 'Mira cada entrevista, fecha límite y seguimiento en un solo lugar, en tu zona horaria.',
            href: '/es/calendario-de-busqueda-de-empleo',
          },
          {
            icon: 'reminders',
            text: 'Recordatorios',
            body: 'Ten lo de hoy y lo de la próxima semana en una lista, y entra a tus llamadas desde ahí.',
            href: '/es?from=menu#seguimiento',
          },
          {
            icon: 'letter',
            text: 'Cartas de presentación',
            body: 'Convierte tu currículum adaptado en una carta para la misma oferta, con tus propias respuestas.',
            href: '/es?from=menu#cartas',
          },
          {
            icon: 'assessments',
            text: 'Evaluaciones de habilidades',
            body: 'Practica las habilidades de tu perfil, revisa cada respuesta y comparte tu puntaje si quieres.',
            href: '/es/evaluaciones-de-habilidades',
          },
        ],
      },
      {
        id: 'resources',
        title: 'Recursos',
        items: [
          {
            icon: 'examples',
            text: 'Ejemplos de currículum',
            body: 'Mira un currículum terminado para cada plantilla, escrito para un tipo de trabajo real.',
            href: '/es/ejemplos-de-curriculum',
          },
          {
            icon: 'guide',
            text: 'Guía de carta de presentación',
            body: 'Aprende a escribirla, con aperturas por profesión y ejemplos completos.',
            href: '/es/guia-carta-de-presentacion',
          },
          {
            icon: 'blog',
            text: 'Blog',
            body: 'Lee guías breves y con fuentes sobre logros, palabras clave, extensión y formato.',
            href: '/es/blog',
          },
          {
            icon: 'ats',
            text: 'Formato de currículum para ATS',
            body: 'Descubre qué diseños lee bien el software de selección y cuáles puede desordenar.',
            href: '/es/blog/formato-de-curriculum-para-ats',
          },
          {
            icon: 'work',
            text: 'De Vuelta al Trabajo',
            body: 'Acceso gratis para personas sin empleo y en una situación difícil.',
            href: '/es/de-vuelta-al-trabajo',
          },
          {
            icon: 'affiliates',
            text: 'Afiliados',
            body: 'Recomienda Resume Graph y gana una comisión por las compras pagadas.',
            href: '/es/afiliados',
          },
        ],
      },
    ],
  },
  story: {
    eyebrow: 'Todo en un solo lugar',
    title:
      'Toda tu búsqueda, desde la primera postulación hasta la oferta aceptada.',
    watch: 'Mira cómo se adapta un currículum, de principio a fin',
    lede: 'Sigue la búsqueda de una contadora sénior, pantalla por pantalla.',
    sample: 'Datos de ejemplo',
    tabs: 'Explora el producto',
    freeLine: (resumes: number, assessments: number) =>
      `Las postulaciones, el calendario y los recordatorios son gratis en todos los planes, sin límite. El plan gratis también incluye ${resumes} currículums adaptados o cartas de presentación y ${assessments} evaluaciones de habilidades.`,
    chapters: [
      {
        id: 'seguimiento',
        tab: 'Postulaciones',
        chip: 'Oferta aceptada en Harbor & Pine',
        shot: 'board',
        area: 'Postulaciones',
        title: 'Cada postulación, de un vistazo',
        body: 'Mueve cada tarjeta de Enviada a Aceptada, ve cada entrevista en un calendario y recibe un aviso antes de que se te pase un seguimiento. Gratis y sin límite.',
        alt: 'Un tablero de postulaciones de contabilidad, con una tarjeta en Aceptada',
        points: [
          'Cada puesto, por etapa',
          'Entrevistas y recordatorios en un calendario',
          'El currículum enviado, en su tarjeta',
        ],
      },
      {
        id: 'adaptar',
        tab: 'Currículums IA',
        chip: 'Coincidencia: de 58% a 92%',
        shot: 'resume',
        area: 'Currículums adaptados',
        title: 'Un currículum hecho para esta oferta',
        body: 'Ve lo que pide la oferta y lo que tu currículum ya muestra. Responde unas preguntas y se escribe solo con lo que es cierto.',
        alt: 'Un currículum de contabilidad adaptado, junto a su coincidencia y sus mejoras',
        points: [
          'Un informe por cada oferta',
          'Solo con lo que es cierto',
          'Plantillas legibles por ATS',
        ],
      },
      {
        id: 'cartas',
        tab: 'Cartas',
        chip: 'Escrita con tus propias respuestas',
        shot: 'letter',
        area: 'Cartas',
        title: 'La carta, sin la página en blanco',
        body: 'Escrita con el mismo currículum y tus respuestas, para que siempre coincidan. Edita cada palabra antes de enviarla.',
        alt: 'Una carta de presentación para un puesto de Contadora Sénior',
        points: [
          'Basada en tu trabajo real',
          'Edítala como quieras',
          'Lista para enviar',
        ],
      },
      {
        id: 'evaluaciones',
        tab: 'Evaluaciones',
        chip: '95% en conciliación de cuentas',
        shot: 'assessments',
        area: 'Evaluaciones',
        title: 'Demuestra lo que sabes',
        body: 'Haz una prueba de las habilidades de tu perfil, mira tu resultado y muéstralo en tu currículum público si quieres.',
        alt: 'Evaluaciones de habilidades de una contadora, con resultados en US GAAP y conciliación de cuentas',
        points: [
          '21 preguntas por prueba',
          'Privado salvo que lo compartas',
          'Cada repetición trae preguntas nuevas',
        ],
      },
    ],
  },
  tracker: {
    points: [
      {
        title: 'Sabes en qué va cada una.',
        body: 'Mueve cada puesto de enviada a entrevista y a oferta en un tablero, u ordénalas en una lista. Filtra por etapa y encuentra cualquier puesto en segundos.',
      },
      {
        title: 'No te pierdes ninguna entrevista.',
        body: 'Agrega cada ronda con su zona horaria y su enlace. Tu calendario te muestra lo que viene y entras a la llamada con un clic.',
      },
      {
        title: 'Te acuerdas de dar seguimiento.',
        body: 'Crea recordatorios, mira qué toca hoy y cómo avanza tu búsqueda semana a semana.',
      },
      {
        title: 'Gratis, y tus datos son tuyos.',
        body: 'El seguimiento está en todos los planes y no consume tu cupo. Descárgalo como hoja de cálculo cuando quieras.',
      },
    ],
    mock: {
      title: 'Postulaciones',
      meta: '4 activas · 1 entrevista esta semana',
      columns: [
        {
          stage: 'Enviada',
          cards: [
            { role: 'Contador sénior', org: 'Clínica Del Valle' },
            { role: 'Analista financiero', org: 'Grupo Ribera' },
          ],
        },
        {
          stage: 'Entrevistas',
          cards: [
            {
              role: 'Gerente de finanzas',
              org: 'Alimentos del Norte',
              next: 'Próxima ronda · Mañana, 16:00',
              join: 'Entrar',
            },
          ],
        },
        {
          stage: 'Oferta',
          cards: [{ role: 'Contralor', org: 'Aster & Vale' }],
        },
      ],
    },
  },
  coverageLabel: { strong: 'Sólido', partial: 'Parcial', none: 'Hueco' },
  requirementMock: {
    posting: 'Contador sénior · Alder Foods',
    meta: '4 requisitos',
    rows: [
      {
        kind: 'Imprescindible',
        text: 'Cierre mensual de un grupo multientidad',
        coverage: 'strong',
      },
      {
        kind: 'Imprescindible',
        text: 'NetSuite u otro ERP similar',
        coverage: 'partial',
      },
      {
        kind: 'Imprescindible',
        text: 'Automatización del cierre',
        coverage: 'none',
      },
      {
        kind: 'Deseable',
        text: 'CPA, o en camino de obtenerlo',
        coverage: 'partial',
      },
    ],
  },
  interviewMock: {
    title: 'Preguntas rápidas',
    progress: 'Pregunta 1 de 2',
    question:
      'Mencionas que mejoraste el cierre mensual. ¿Qué cambió, y cuánto?',
    answerLabel: 'Tu respuesta',
    answer:
      'Automaticé las conciliaciones bancarias en NetSuite. El cierre pasó de 10 días a 6 en dos trimestres.',
    note: 'Con eso basta: esto entra directo en tu currículum.',
  },
  auditMock: {
    rows: [
      {
        state: 'ok',
        text: 'Reescribimos 3 líneas para <em>“cierre mensual de un grupo multientidad”</em>',
      },
      {
        state: 'ok',
        text: 'Mostramos <em>automatización del cierre</em>, desde tus respuestas',
      },
      {
        state: 'gap',
        text: 'Todavía falta: <em>CPA, o en camino de obtenerlo</em>',
      },
    ],
    foot: 'Para que sepas en qué trabajar después.',
  },
  heroVideo: {
    ...HERO_VIDEO,
    name: 'Cómo adaptar tu currículum a una oferta con Resume Graph',
    description:
      'Daniela, contadora sénior, pega una oferta, responde unas preguntas cortas y obtiene un currículum adaptado al puesto; luego elige una plantilla y escribe la carta de presentación. Video en inglés, menos de dos minutos.',
    label:
      'Mira cómo Resume Graph adapta el currículum de Daniela a una oferta de contadora sénior, desde el registro hasta la carta de presentación. Video en inglés.',
    close: 'Cerrar video',
  },
  heroResume: {
    label:
      'Ejemplo: el currículum de una gerente de producto sénior adaptado a un puesto de Group Product Manager en pagos, en la plantilla Contemporary. La coincidencia pasó del 58 % al 92 %, con 10 de 11 requisitos cubiertos.',
    job: {
      label: 'Adaptado para',
      title: 'Group Product Manager, Pagos',
      org: 'Northwind Pay · Remoto',
    },
    template: 'Contemporary · Apta para ATS',
    score: { label: 'Coincidencia', from: 'antes 58 %' },
    met: { label: 'Requisitos cubiertos', value: '10 de 11' },
    changes: {
      title: 'Qué cambió',
      items: [
        'Los resultados en pagos, arriba',
        'Stripe y Adyen, como dice la oferta',
        'El equipo que nos contaste que diriges',
      ],
    },
    resume: {
      name: 'Sofía Lindqvist',
      role: 'Gerente de producto sénior, Pagos',
      contact: 'sofia.lindqvist@example.com · +34 612 555 137 · Madrid',
      summary:
        'Líder de producto con nueve años en pagos y fintech. Llevé dos productos desde su lanzamiento hasta 40 M$ de ingresos anuales y formé los equipos que los dirigen.',
      experience: [
        {
          title: 'Gerente de producto sénior, Pagos',
          org: 'Lumen Bank',
          dates: '2021-03 — Actual',
          bullets: [
            'Dirigí el rediseño del checkout en 14 mercados: conversión +18 %, pérdidas por fraude −22 %.',
            'Lancé los pagos instantáneos con Stripe y Adyen, hoy 40 M$ de ingresos anuales.',
            'Dirijo un equipo de 4 gerentes de producto y 2 diseñadores; defino la hoja de ruta con el CFO.',
          ],
        },
        {
          title: 'Gerente de producto',
          org: 'Fieldstone Commerce',
          dates: '2018-01 — 2021-02',
          bullets: [
            'Lancé la facturación por suscripción a 3.000 comercios en su primer año.',
            'Más de 60 pruebas A/B al año; los experimentos, parte de cada lanzamiento.',
          ],
        },
        {
          title: 'Gerente de producto asociada',
          org: 'Orbit Analytics',
          dates: '2015-07 — 2017-12',
          bullets: [
            'Llevé el creador de paneles de la beta a 12.000 usuarios semanales.',
          ],
        },
      ],
      education: [
        { degree: 'MBA', school: 'INSEAD', dates: '2013 — 2015' },
        {
          degree: 'Grado en Economía',
          school: 'Stockholm School of Economics',
          dates: '2009 — 2012',
        },
      ],
      skills: [
        { group: 'Producto', items: 'Hoja de ruta · Precios · Discovery' },
        { group: 'Pagos', items: 'Tarjetas · ACH · SEPA · PCI DSS' },
        { group: 'Datos', items: 'SQL · Amplitude · Looker' },
      ],
      links: [
        { label: 'linkedin.com/in/sofialindqvist', url: 'https://example.com' },
      ],
      certifications: ['Certified Scrum Product Owner (2019)'],
      custom: [
        {
          heading: 'Conferencias',
          entries: [{ title: 'Money20/20 Europe', detail: '2024' }],
        },
      ],
    },
  },
  heroDemo: {
    label:
      'Ejemplo en cinco pasos: se lee una oferta de contador sénior y se resaltan los términos que filtra; sus cinco requisitos se comparan con el currículum como fuerte, parcial o brecha, con una coincidencia del 58 %; se responde una pregunta sobre la automatización del cierre —pasó de 10 días a 6—; dos logros vagos se reescriben en concreto y con los términos de la oferta; y el currículum terminado se muestra en la plantilla Executive, con la coincidencia en 89 %, cuatro requisitos cubiertos y uno que todavía falta.',
    window: 'Resume Graph',
    steps: ['Oferta', 'Huecos', 'Respuesta', 'Reescrito', 'Adaptado'],
    posting: {
      title: 'Contador sénior',
      company: 'Alder Foods · Híbrido',
      lines: [
        'Liderar el <mark>cierre mensual</mark> de un <mark>grupo multientidad</mark>',
        'Preparar <mark>conciliaciones de balance</mark> bajo <mark>US GAAP</mark>',
        'Uso diario de <mark>NetSuite</mark>; <mark>CPA</mark> deseable',
        'Impulsar la <mark>automatización del cierre</mark> y la mejora de procesos',
      ],
      resume: {
        label: 'Tu currículum',
        file: 'martin-robles-cv.pdf',
        meta: '3 puestos · 7 años',
      },
      status: 'Leyendo la oferta…',
    },
    requirements: {
      title: 'Lo que pide este puesto',
      scoreLabel: 'Coincidencia',
      rows: [
        {
          kind: 'Imprescindible',
          text: 'Cierre mensual multientidad',
          coverage: 'strong',
        },
        {
          kind: 'Imprescindible',
          text: 'Conciliaciones bajo US GAAP',
          coverage: 'strong',
        },
        {
          kind: 'Imprescindible',
          text: 'NetSuite u otro ERP similar',
          coverage: 'partial',
        },
        {
          kind: 'Imprescindible',
          text: 'Automatización del cierre',
          coverage: 'none',
        },
        {
          kind: 'Deseable',
          text: 'CPA, o en camino de obtenerlo',
          coverage: 'partial',
        },
      ],
    },
    question: {
      progress: 'Pregunta 1 de 2',
      next: 'Siguiente pregunta',
      text: 'Tu currículum dice que “mejoraste el cierre”. ¿Qué cambió, y cuánto?',
      answerLabel: 'Tu respuesta',
      answer:
        'Automaticé las conciliaciones bancarias en NetSuite. El cierre pasó de 10 días a 6.',
      note: 'Con eso basta: esto entra directo en tu currículum.',
    },
    rewrite: {
      title: 'Tus logros, reescritos para este puesto',
      before: 'Antes',
      after: 'Después',
      fresh: 'de tu respuesta',
      pairs: [
        {
          before: 'Responsable del cierre mensual y las conciliaciones.',
          after:
            'Reduje el <mark>cierre mensual</mark> de 10 a 6 días <mark>automatizando las conciliaciones bancarias</mark> en <mark>NetSuite</mark>',
        },
        {
          before: 'Apoyé en la auditoría anual.',
          after:
            'Preparé la documentación de auditoría de <mark>3 entidades</mark> bajo <mark>US GAAP</mark>; cerré 2025 sin ajustes materiales',
        },
      ],
    },
    result: {
      template: 'Plantilla Executive · apta para ATS',
      actions: ['PDF', 'Carta', 'Traducir'],
      scoreLabel: 'Coincidencia con esta oferta',
      receipt: '4 de 5 requisitos cubiertos · 1 todavía falta',
      resume: {
        name: 'Martín Robles',
        role: 'Contador sénior · Ciudad de México',
        contact: 'martin.robles@example.com · +52 55 5555 0192',
        links: [],
        summary:
          'Siete años en cierres multientidad, conciliaciones y auditoría.',
        experience: [
          {
            title: 'Contador sénior',
            org: 'Grupo Alameda',
            dates: '2021-04 — Actual',
            bullets: [
              'Reduje el cierre mensual de 10 a 6 días automatizando las conciliaciones bancarias en NetSuite',
              'Preparé la documentación de auditoría de 3 entidades bajo US GAAP; cerré 2025 sin ajustes materiales',
              'Concilié más de 40 cuentas de balance al mes en 3 entidades',
            ],
          },
          {
            title: 'Contador',
            org: 'Ferrer & Soto Auditores',
            dates: '2018-06 — 2021-03',
            bullets: [
              'Preparé pólizas y provisiones para 12 clientes de auditoría',
              'Armé el reporte de antigüedad de saldos en Power Query; la revisión tomó la mitad',
            ],
          },
        ],
        education: [
          {
            degree: 'Licenciatura en Contaduría',
            school: 'Universidad Nacional Autónoma de México',
            dates: '2014 — 2018',
          },
        ],
        skills: [
          { group: 'ERP', items: 'NetSuite, SAP B1' },
          { group: 'Reportes', items: 'US GAAP, consolidación' },
        ],
        certifications: ['CPA: secciones FAR y AUD aprobadas'],
        custom: [],
      },
    },
  },

  included: {
    letter: {
      title: 'Una carta de presentación a juego.',
      body: 'Escrita a partir de tu currículum adaptado y de tus respuestas, para que ambos cuenten la misma historia.',
      more: 'Lee la guía de carta de presentación',
      greeting: 'Estimado equipo de selección:',
      line: 'En Grupo Alameda reduje el cierre mensual de 10 a 6 días automatizando las conciliaciones bancarias…',
    },
    translate: {
      title: 'Tu currículum en otro idioma.',
      body: (languages) =>
        `Traduce un currículum terminado a cualquiera de ${languages} idiomas. Volver al original es gratis mientras no lo hayas editado.`,
    },
    export: {
      title: 'Edita, elige un diseño y descarga.',
      body: 'Cambia cualquier línea tú mismo y cambia de plantilla cuando quieras, en todos los planes. Cópialo como texto plano gratis, o exporta el currículum diseñado, listo para imprimir, con Pro.',
      file: 'martin-robles.pdf',
      action: 'Descargar',
    },
  },
  showcase: [
    {
      figure: 'requirements',
      step: '01',
      time: 'Unos segundos',
      title: 'Pega la oferta.',
      body: 'Resume Graph enumera lo que pide el puesto y te muestra qué partes ya cubre tu currículum.',
      label:
        'Ejemplo: una oferta de contador sénior dividida en cuatro requisitos, cada uno marcado como imprescindible o deseable y contrastado con el currículum como sólido, parcial o hueco',
    },
    {
      figure: 'interview',
      step: '02',
      time: 'Unos cinco minutos',
      title: 'Responde unas preguntas cortas.',
      body: 'Solo sobre lo que pide la oferta y tu currículum todavía no muestra. Responde con tus palabras: no hay nada que preparar.',
      label:
        'Ejemplo: una pregunta corta sobre la mejora del cierre mensual, respondida con un resultado concreto: de 10 días a 6',
    },
    {
      figure: 'audit',
      step: '03',
      time: 'Menos de dos minutos',
      title: 'Recibe tu currículum adaptado.',
      body: 'Un currículum claro y fácil de leer, escrito para este puesto, con una nota breve de qué cambió y qué podrías agregar.',
      label:
        'Ejemplo de informe de coincidencia: dos requisitos que ahora muestra el currículum y uno que aún falta',
    },
  ],
  /*
   * Candidatos propios, no una traducción de los ingleses. Una persona inventada
   * se lee como plantilla en cuanto su nombre y su empleo vienen de otro idioma,
   * y estas cuatro existen para mostrar a quién sirve cada plantilla. Las claves
   * sí coinciden con el catálogo: eso es lo que se verifica.
   */
  templateGallery: {
    eyebrow: 'Plantillas para cada profesión',
    heading:
      'Plantillas de currículum, todas fáciles de leer para el software de selección.',
    lede: 'Diseños de una columna y de dos columnas, de clásicas a ejecutivas y creativas, y todas compatibles con ATS, para que el software de selección las lea bien. Elige una y empieza con ella.',
    selectLabel: 'Elegir plantilla',
    prev: 'Plantillas anteriores',
    next: 'Más plantillas',
    selectFor: (template) => `Elegir la plantilla ${template}`,
    atsBadge: 'Compatible con ATS',
    atsBadgeFor: (template) =>
      `Por qué la plantilla ${template} es compatible con ATS`,
    sections: {
      experience: 'Experiencia',
      skills: 'Habilidades técnicas',
      education: 'Formación',
      profile: 'Resumen profesional',
      links: 'Enlaces',
      certifications: 'Certificaciones',
    },
    previews: PREVIEWS_ES,
  },
  subscribe: {
    title: 'Entérate de las novedades.',
    body: 'Notas ocasionales sobre nuevas plantillas, nuevas reglas de la guía y lo que cambió.',
    label: 'Correo electrónico',
    placeholder: 'tu@ejemplo.com',
    cta: 'Mantenme al tanto',
    note: 'Sin spam. Te das de baja en un clic, cuando quieras.',
  },
  fit: {
    cases: [
      {
        kind: 'close',
        title: '¿Ya encaja bien?',
        body: 'Casi no te pregunta nada y afina la redacción, para que tus puntos fuertes se lean con claridad.',
      },
      {
        kind: 'far',
        title: '¿Está lejos de la oferta?',
        body: 'Te pregunta por el trabajo detrás de cada requisito que falta y reescribe tu currículum a partir de tus respuestas.',
      },
    ],
    before: 'Antes',
    after: 'Después',
    foot: 'En ambos casos ves tu coincidencia antes y después, medida contra esa oferta.',
  },
  planText: {
    taglines: {
      free: 'Descubre lo que hace antes de pagar nada.',
      starter: 'Ideal para una búsqueda de empleo enfocada.',
      pro: 'Para quienes postulan todas las semanas.',
    },
    creditsName: 'Pago por uso',
    line: (english) => {
      if (PLAN_LINES_ES[english]) return PLAN_LINES_ES[english];
      const n = /^(\d+) /.exec(english)?.[1];
      return n
        ? PLAN_LINES_ES[english.replace(/^\d+/, '{n}')]?.replace('{n}', n)
        : undefined;
    },
  },
  proof: [
    {
      title: 'Pregunta antes de escribir',
      body: 'Si la oferta pide algo que tu currículum no menciona, te pregunta. Solo escribe lo que tú confirmas.',
      example: 'question',
    },
    {
      title: 'Te dice lo que todavía falta',
      body: 'Si la oferta pide algo que no has mostrado, te lo indica y lo deja fuera. Tú decides qué agregar, sin sorpresas en la entrevista.',
      example: 'gaps',
    },
    {
      title: 'Sus reglas de redacción son públicas',
      body: 'Cada regla de currículum que sigue está publicada, con su porqué y las fuentes de donde viene. Puedes leerlas cuando quieras.',
      example: 'rules',
    },
  ],
  socialLabel: (network) => `Resume Graph en ${network}`,
  payMarks: {
    heading: 'Pago seguro',
    note: 'Los datos de la tarjeta se ingresan en los campos cifrados de PayPal y nunca llegan a nuestros servidores.',
  },
  rules: {
    count: (rules, areas) => `${rules} reglas en ${areas} áreas, entre ellas:`,
    examples: [
      {
        text: 'Cada viñeta dice qué hiciste, cómo y el resultado, con tus propias cifras.',
        read: 'impact',
      },
      {
        text: 'Las palabras de la oferta, donde tu experiencia las respalda.',
        read: 'keywords',
      },
      {
        text: 'Una sola columna y nombres de sección que el software de selección lee.',
        read: 'ats-format',
      },
    ],
    more: 'Lee todas las reglas',
  },
  footerColumns: [
    {
      title: 'Producto',
      links: [
        { text: 'Por qué adaptar', href: '/es#problema' },
        { text: 'Cómo funciona', href: '/es#como' },
        { text: 'Precios', href: '/es#precios' },
        { text: 'Preguntas', href: '/es#faq' },
        { text: 'Ejemplos de currículum', href: '/es/ejemplos-de-curriculum' },
        {
          text: 'Guía de carta de presentación',
          href: '/es/guia-carta-de-presentacion',
        },
        { text: 'Blog', href: '/es/blog' },
      ],
    },
    {
      title: 'Empezar',
      links: [
        { text: 'Abrir la app', href: '%APP_URL%?from=footer' },
        { text: 'Creador de currículum', href: '%APP_URL%?from=footer' },
        {
          text: 'Seguimiento de postulaciones',
          href: '/es/seguimiento-de-postulaciones',
        },
        {
          text: 'Calendario de búsqueda de empleo',
          href: '/es/calendario-de-busqueda-de-empleo',
        },
        {
          text: 'Evaluaciones de habilidades',
          href: '/es/evaluaciones-de-habilidades',
        },
        { text: 'Afiliados', href: '/es/afiliados' },
        { text: 'De Vuelta al Trabajo', href: '/es/de-vuelta-al-trabajo' },
        { text: 'Extensión de Chrome', href: `${CHROME_EXTENSION_URL}?hl=es` },
      ],
    },
    {
      title: 'Legal',
      links: [
        { text: 'Privacidad', href: '/es/privacidad' },
        { text: 'Términos', href: '/es/terminos' },
      ],
    },
  ],
  ui: {
    termTabs: { monthly: 'Mensual', quarterly: 'Trimestral', annual: 'Anual' },
    billingPeriodFor: (plan) => `Periodo de facturación de ${plan}`,
    perMonth: '/ mes',
    billedEvery: (amount, every) => `${amount} facturados cada ${every}`,
    saving: (amount, percent) =>
      `Ahorras ${amount} (${percent} %) frente al pago mensual`,
    savingBase: 'La tarifa con la que se comparan los demás periodos.',
    recommended: 'Recomendado',
    noSubscription: 'Sin suscripción',
    everythingIn: (plan) => `Todo lo de ${plan}, más`,
    allFeatures: (n) => `Ver las ${n} funciones`,
    unlimitedNote: ({ feature, cover_letter, assessment }) =>
      `Ilimitado significa sin límite mensual. Para evitar el uso automatizado, cada función permite hasta ${feature} al día, las cartas de presentación ${cover_letter} y las evaluaciones ${assessment}.`,
    startOn: (plan) => `Empezar con ${plan}`,
    creditsBilled: (min) =>
      `Compra los que necesites, desde ${min}. Pagas una sola vez.`,
    creditsVolume: (tiers) => `Menos por currículum si compras más: ${tiers}.`,
    volumeTier: (price, from) => `${price} desde ${from}`,
    creditsCta: 'Elegir cuántos',
    perResume: 'por currículum',
    month: 'mes',
    months: (n) => `${n} meses`,
    langSwitchLabel: 'View in English',
    heroTrust:
      'Unos 10 minutos · Hecho con tu propia experiencia · Bórralos cuando quieras',
    heroProof: (n) =>
      n === 1
        ? 'Tu primer currículum es gratis, sin tarjeta · Tus datos no entrenan ninguna IA'
        : `Tus primeros ${n} currículums son gratis, sin tarjeta · Tus datos no entrenan ninguna IA`,
    heroProofFigure: (n) =>
      n === 1 ? 'primer currículum' : `primeros ${n} currículums`,
  },
  affiliate: {
    rateTitle: (purchase) =>
      purchase === 'monthly'
        ? 'Se suscriben con pago mensual'
        : purchase === 'longer'
          ? 'Pagan un trimestre o un año'
          : 'Compran créditos de currículum',
    rateBody: (percent, months) =>
      `Ganas el ${percent} % de cada uno de estos pagos durante sus primeros ${months} meses.`,
    exampleMonthly: (each, total, months, plan) =>
      `${each} al mes con ${plan}: ${total} en ${months} meses`,
    exampleLonger: (amount, price, months, plan) =>
      `${amount} por ${months} meses de ${plan} a ${price}`,
    exampleCredits: (amount, count, price) =>
      `${amount} por ${count} créditos a ${price}`,
    note: (plan) => `Calculado sobre ${plan} y los precios de la`,
    terms: {
      window: (days) =>
        `Una compra cuenta si se hace en los ${days} días siguientes a la primera visita desde tu enlace. Después, no se gana nada.`,
      duration: (months) =>
        `Ganas sobre sus compras durante ${months} meses desde la primera, no de por vida.`,
      paidOnly:
        'Solo las compras pagadas generan comisión. Una cuenta gratuita no genera nada.',
      kept: (days) =>
        `La comisión se gana sobre el dinero que conservamos: un pago reembolsado o con contracargo no genera nada, así que cada pago se retiene ${days} días antes de poder pagarse.`,
      payout: (minimum) =>
        `Se paga mensualmente por PayPal cuando tu saldo llega a ${minimum}, calculado sobre lo que pagaron, sin impuestos.`,
    },
  },
};
