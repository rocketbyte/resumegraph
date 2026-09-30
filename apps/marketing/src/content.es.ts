import type { SiteCopy } from './locale.js';
import type { FaqEntry } from './content.js';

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

function esFaq(freeLimit: number): FaqEntry[] {
  const allowance =
    freeLimit === 1
      ? 'un currículum adaptado'
      : `${freeLimit} currículums adaptados`;
  return [
    {
      q: '¿En qué se diferencia de pedirle a un chatbot que reescriba mi currículum?',
      a: 'Un chatbot solo tiene la página que le pegas, así que puede repetir tu currículum o adornarlo, y no sabe qué evalúa el puesto. Resume Graph primero te hace unas preguntas cortas —las que haría un buen reclutador sobre el trabajo detrás de cada línea— y luego escribe a partir de tu currículum más tus respuestas. Por eso el documento final es lo bastante concreto para pasar el filtro y sostenerse en la conversación que viene después.',
    },
    {
      q: '¿Cuánto tarda un currículum adaptado?',
      a: 'Unos diez minutos, y la mayor parte la pasas escribiendo tú. El análisis y la redacción toman menos de dos minutos entre los dos; el resto son unas pocas preguntas que respondes en una o dos frases cada una.',
    },
    {
      q: '¿El resultado pasa los filtros ATS?',
      a: 'Sí, y por construcción. Una sola columna, sin tablas ni gráficos, orden de secciones estándar, fechas AAAA-MM y las palabras clave tal como las escribe la oferta. Puedes copiarlo como texto plano y sobrevive a cualquier lector automático.',
    },
    {
      q: '¿Qué pasa con mi currículum y mis respuestas?',
      a: 'Se guardan de forma privada en tu cuenta y se usan únicamente para producir tus propios currículums y cartas de presentación. Nunca se comparten, nunca se venden y nunca se usan para entrenar ningún modelo.',
    },
    {
      q: '¿Necesito tarjeta para empezar?',
      a: `No. El plan gratuito te da ${allowance} para probarlo, sin tarjeta y sin cuenta regresiva de prueba.`,
    },
    {
      q: '¿Cuántas preguntas me va a hacer?',
      a: 'Solo las que necesita: una por cada requisito que tu currículum todavía no cubre, y ninguna por los que ya cubre bien. A un currículum que ya se acerca a la oferta casi no le pregunta nada. No hay nada que preparar ni ningún formulario que llenar: cada pregunta es una frase sencilla que respondes con tus palabras.',
    },
    {
      q: '¿Puedo solo crear y editar un currículum, sin adaptarlo?',
      a: 'Sí. Las plantillas, la edición y la exportación están incluidas en todos los planes, incluido el gratuito, y cuestan muy poco. Adaptar el currículum a una oferta concreta es para lo que está hecho el producto, y es donde vas a notar la diferencia.',
    },
    {
      q: '¿También escribe la carta de presentación?',
      a: 'Sí, a partir de un currículum ya adaptado y de las mismas respuestas, para que la carta y el currículum cuenten una sola historia sobre el mismo puesto.',
    },
  ];
}

export const ES: SiteCopy = {
  lang: 'es',
  tagline:
    'Currículums adaptados con criterio de reclutador, para cada puesto al que apliques.',
  description:
    'Resume Graph lee la oferta como la lee un equipo de contratación, te hace unas preguntas cortas sobre el trabajo detrás de tus líneas y escribe un currículum adaptado a ese puesto, aplicando las convenciones que revisan los reclutadores y los sistemas ATS en 2026.',
  faqEntries: esFaq,
  features: (languages) => [
    'Adapta tu currículum a la descripción de la oferta',
    'Lee cada requisito y muestra qué cubre ya tu currículum',
    'Hace preguntas cortas sobre el trabajo detrás de cada logro',
    'Plantillas de currículum aptas para ATS',
    'Cartas de presentación a partir de tu currículum adaptado',
    `Traducción a ${languages} idiomas`,
    'Un perfil profesional con toda tu trayectoria',
    'Exportación a PDF',
  ],
  problem: [
    {
      title: 'Cada oferta evalúa con sus propias palabras',
      body: 'Escribe “reportes de fin de mes” donde la oferta dice “cierre mensual” y apareces como un hueco, con la misma experiencia detrás.',
      fix: [1],
      read: 'keywords',
    },
    {
      title: 'Tu mejor trabajo nunca llega a la página',
      body: 'El alcance que tuviste, los números que moviste. Escrito una vez para todos, todo eso queda implícito.',
      fix: [2, 3],
      example: true,
      read: 'impact',
    },
    {
      title: 'Los lectores automáticos descartan lo que no entienden',
      body: 'Columnas, tablas, iconos. El sistema los pierde en silencio, y con ellos todo lo que pusiste dentro.',
      fix: [4],
      read: 'ats-format',
    },
  ],
  problemFix: 'Se resuelve en',
  careerProfile: {
    points: [
      {
        title: 'Se arma solo.',
        body: 'Tu primer currículum adaptado se convierte en tu perfil profesional. Suma currículums anteriores y se combinan sin inventar una línea.',
      },
      {
        title: 'Tú decides qué se queda.',
        body: 'Después de cada adaptación te ofrece guardar lo que contaste de tu trabajo, y tú eliges qué se queda.',
      },
      {
        title: 'En el plan gratuito, y tuyo.',
        body: 'Tu perfil profesional está incluido en el plan gratuito y se guarda hasta que lo elimines, cuando quieras.',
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
  coverageLabel: { strong: 'Sólido', partial: 'Parcial', none: 'Hueco' },
  requirementMock: {
    posting: 'Ingeniero Backend Senior · Pagos',
    meta: '4 requisitos',
    rows: [
      {
        kind: 'Imprescindible',
        text: 'Sistemas distribuidos en producción',
        coverage: 'strong',
      },
      {
        kind: 'Imprescindible',
        text: 'Experiencia en pagos o contabilidad',
        coverage: 'partial',
      },
      {
        kind: 'Imprescindible',
        text: '5+ años liderando un equipo distribuido',
        coverage: 'none',
      },
      { kind: 'Deseable', text: 'Terraform', coverage: 'none' },
    ],
  },
  interviewMock: {
    title: 'Preguntas rápidas',
    progress: 'Pregunta 2 de 5',
    question:
      'Mencionas que mejoraste la fiabilidad del sistema. ¿Qué cambió exactamente, y cuánto?',
    answerLabel: 'Tu respuesta',
    answer:
      'Bajamos la latencia p99 del checkout de 840 ms a 210 ms en dos trimestres, y subimos la disponibilidad de 99,2 % a 99,95 %.',
    note: 'Con eso basta: esto entra directo en tu currículum.',
  },
  auditMock: {
    rows: [
      {
        state: 'ok',
        text: 'Reescribimos 4 líneas para <em>“responsable de la fiabilidad en producción”</em>',
      },
      {
        state: 'ok',
        text: 'Evidenciamos <em>Terraform</em>, desde tus respuestas',
      },
      {
        state: 'gap',
        text: 'Por reforzar: <em>5+ años liderando un equipo distribuido</em>',
      },
    ],
    foot: 'Te lo informamos para que sepas en qué trabajar.',
  },
  heroDemo: {
    label:
      'Ejemplo en cinco pasos: se lee una oferta de contador sénior y se resaltan los términos que filtra; sus cinco requisitos se comparan con el currículum como fuerte, parcial o brecha, con una coincidencia del 58 %; se responde una pregunta sobre la automatización del cierre —pasó de 10 días a 6—; dos logros vagos se reescriben en concreto y con los términos de la oferta; y el currículum terminado se muestra en la plantilla Executive, con la coincidencia en 89 %, cuatro requisitos evidenciados y uno por reforzar.',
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
      status: 'Leyéndola como la lee un equipo de contratación…',
    },
    requirements: {
      title: 'Lo que filtra este puesto',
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
      receipt: '4 de 5 requisitos evidenciados · 1 por reforzar',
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
      title: 'Una carta que cuenta la misma historia.',
      body: 'Escrita a partir de tu currículum adaptado y de las mismas respuestas, para que la carta y el currículum digan lo mismo sobre el puesto.',
      greeting: 'Estimado equipo de selección:',
      line: 'En Grupo Alameda reduje el cierre mensual de 10 a 6 días automatizando las conciliaciones bancarias…',
    },
    translate: {
      title: 'El mismo currículum, en otro idioma.',
      body: (languages) =>
        `Traduce un currículum terminado a cualquiera de ${languages} idiomas. Volver al original no cuesta nada mientras no lo edites.`,
    },
    export: {
      title: 'Edítalo, elige plantilla y descarga el PDF.',
      body: 'Cambia cualquier línea tú mismo, pasa entre plantillas aptas para ATS y exporta en PDF, en todos los planes, incluido el gratuito.',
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
      body: 'Vuelve convertida en la lista de requisitos con los que realmente te evalúan, cada uno contrastado con el currículum que ya tienes.',
      label:
        'Ejemplo: una oferta de empleo dividida en cuatro requisitos, cada uno marcado como imprescindible o deseable y contrastado con el currículum como sólido, parcial o hueco',
    },
    {
      figure: 'interview',
      step: '02',
      time: 'Cinco minutos',
      title: 'Responde un par de preguntas.',
      body: 'Solo donde la oferta pide algo que tu currículum todavía no muestra. Lenguaje sencillo, tus propias palabras, nada que preparar.',
      label:
        'Ejemplo: una pregunta corta sobre una afirmación de fiabilidad, respondida por la persona con cifras concretas de latencia y disponibilidad',
    },
    {
      figure: 'audit',
      step: '03',
      time: 'Menos de dos minutos',
      title: 'Recibe el currículum y las cuentas claras.',
      body: 'Un documento limpio de una sola columna escrito según las convenciones de reclutamiento de 2026, más qué cambió y qué conviene reforzar.',
      label:
        'Ejemplo de informe de coincidencia: dos requisitos evidenciados por la reescritura y uno señalado como pendiente de reforzar',
    },
  ],
  /*
   * Candidatos propios, no una traducción de los ingleses. Una persona inventada
   * se lee como plantilla en cuanto su nombre y su empleo vienen de otro idioma,
   * y estas cuatro existen para mostrar a quién sirve cada plantilla. Las claves
   * sí coinciden con el catálogo: eso es lo que se verifica.
   */
  templateGallery: {
    heading: 'Cuatro plantillas. Todas compatibles con ATS.',
    lede: 'Plantillas de currículum de una columna compatibles con ATS, modernas a dos columnas, ejecutivas y creativas con serifa. Currículums de ejemplo, no clientes: elige una y empieza.',
    selectLabel: 'Elegir plantilla',
    selectFor: (template) => `Elegir la plantilla ${template}`,
    atsBadge: 'Compatible con ATS',
    atsBadgeFor: (template) =>
      `Cómo funciona el formato compatible con ATS — ${template}`,
    sections: {
      experience: 'Experiencia',
      skills: 'Habilidades técnicas',
      education: 'Formación',
      profile: 'Resumen profesional',
      links: 'Enlaces',
      certifications: 'Certificaciones',
    },
    previews: {
      harvard: {
        name: 'Valentina Ocampo',
        role: 'Enfermera · Cuidados intensivos',
        contact: 'v.ocampo@ejemplo.com · (55) 5555-0148 · Ciudad de México',
        summary:
          'Nueve años en UCI y líder de turno, en trauma y recuperación posquirúrgica. Acompaña a personal de nuevo ingreso y gestiona el protocolo de relevo de la unidad.',
        experience: [
          {
            title: 'Enfermera jefe de turno, UCI',
            org: 'Hospital San Bernabé · CDMX',
            dates: '2021-03 — Actualidad',
            bullets: [
              'Unidad de 14 camas en turno noche; relevo 22% más corto tras reescribir la lista SBAR.',
              'Lideró el protocolo de sepsis en tres unidades; antibiótico de 74 a 41 minutos.',
            ],
          },
          {
            title: 'Enfermera asistencial, UCI quirúrgica',
            org: 'Clínica Los Robles',
            dates: '2017-06 — 2021-02',
            bullets: [
              'Acompañó a 11 recién egresadas en su primera rotación; las 11 siguen al año.',
              'Comité de prevención de caídas; caídas por 1.000 días-paciente de 3,1 a 1,4.',
            ],
          },
          {
            title: 'Enfermera médico-quirúrgica',
            org: 'Hospital Comunitario Lakeshore',
            dates: '2015-08 — 2017-05',
            bullets: [
              'Asignación de 6 pacientes en piso de 32 camas; relevo de jefatura en fines de semana.',
            ],
          },
        ],
        education: [
          {
            degree: 'Licenciatura en Enfermería',
            school: 'Universidad Nacional',
            dates: '2011 — 2015',
          },
        ],
        skills: [
          {
            group: 'Clínica',
            items: 'ACLS · BLS · Ventilación mecánica · Triaje',
          },
          { group: 'Sistemas', items: 'Epic · Cerner · CPOE' },
          {
            group: 'Liderazgo',
            items: 'Docencia · Jefatura de turno · Auditoría',
          },
        ],
        links: [
          { label: 'linkedin.com/in/vocampo', url: 'https://ejemplo.com' },
        ],
        certifications: [
          'CCRN — Cuidados críticos de adultos (2019)',
          'TNCC — Enfermería en trauma (2018)',
        ],
        custom: [
          {
            heading: 'Comités',
            entries: [
              {
                title: 'Comité de prevención de caídas',
                detail: 'Representante de unidad, 2019 — 2022',
              },
            ],
          },
        ],
      },
      executive: {
        name: 'Andrés Villalobos',
        role: 'Director de Operaciones',
        contact: 'a.villalobos@ejemplo.com · (11) 5555-0172 · Buenos Aires',
        summary:
          'Líder de operaciones que escala logística regional en crecimiento acelerado. Responsable de P&L, diseño de red y proveedores en cuatro centros y 180 personas.',
        experience: [
          {
            title: 'Director de Operaciones',
            org: 'Distribuidora Norteña',
            dates: '2020-01 — Actualidad',
            bullets: [
              'Volumen ×3 sin ampliar plantilla; entregas a tiempo de 91% a 98%.',
              'Renegoció 14 contratos de transporte; costo de flete por unidad 19% menor.',
              'Instauró S&OP entre ventas y suministro; error de pronóstico de 28% a 11%.',
            ],
          },
          {
            title: 'Gerente Regional de Operaciones',
            org: 'Transportes Vessel',
            dates: '2016-08 — 2019-12',
            bullets: [
              'Abrió cuatro centros en plazo; presupuesto regional de 12 M USD.',
              'Bajó el personal eventual de 31% a 8% de las horas con un equipo propio.',
            ],
          },
          {
            title: 'Supervisor de Operaciones',
            org: 'Logística Copperline',
            dates: '2013-04 — 2016-07',
            bullets: [
              'Condujo un turno de 60 personas más una cuadrilla de fin de semana.',
            ],
          },
        ],
        education: [
          {
            degree: 'MBA, Operaciones',
            school: 'Universidad Austral',
            dates: '2014 — 2016',
          },
          {
            degree: 'Ingeniería Industrial',
            school: 'Universidad de Buenos Aires',
            dates: '2007 — 2011',
          },
        ],
        skills: [
          { group: 'Operaciones', items: 'P&L · Lean · S&OP · Diseño de red' },
          { group: 'Comercial', items: 'Negociación · Gestión de contratos' },
          { group: 'Sistemas', items: 'SAP · NetSuite · Power BI' },
        ],
        links: [
          { label: 'linkedin.com/in/avillalobos', url: 'https://ejemplo.com' },
        ],
        certifications: [
          'APICS CSCP (2019)',
          'Lean Six Sigma, Black Belt (2017)',
        ],
        custom: [
          {
            heading: 'Consejos y asesorías',
            entries: [
              {
                title: 'Consejo Logístico de Buenos Aires',
                detail: 'Miembro asesor, 2022 — actualidad',
              },
            ],
          },
        ],
      },
      meridian: {
        name: 'Camila Restrepo',
        role: 'Analista de datos · Crecimiento',
        contact: 'c.restrepo@ejemplo.com · (601) 555-0119 · Bogotá',
        summary:
          'Convierte datos de producto y marketing en decisiones accionables. Construye el modelo y también el tablero que el equipo abre de verdad.',
        experience: [
          {
            title: 'Analista de datos sénior',
            org: 'Grupo Halcyon Retail',
            dates: '2022-04 — Actualidad',
            bullets: [
              'Modelo de abandono detrás de una caída del 18% en fuga voluntaria en un año.',
              'Rehízo la capa analítica en dbt; 340 modelos con pruebas, corrida de 51 a 12 minutos.',
            ],
          },
          {
            title: 'Analista de marketing',
            org: 'Brightline Medios',
            dates: '2019-09 — 2022-03',
            bullets: [
              'Rehízo la atribución; movió 30% del gasto a búsqueda pagada sin subir el CAC.',
              'Programa de 40 experimentos; efecto documentado en 9 de ellos.',
            ],
          },
          {
            title: 'Analista de insights',
            org: 'Fernwood Consumo',
            dates: '2018-01 — 2019-08',
            bullets: [
              'Reporte semanal de categoría para seis cuentas nacionales.',
            ],
          },
        ],
        education: [
          {
            degree: 'Estadística',
            school: 'Universidad de los Andes',
            dates: '2014 — 2018',
          },
        ],
        skills: [
          { group: 'Lenguajes', items: 'SQL · Python · R' },
          { group: 'Stack', items: 'dbt · Snowflake · Looker · Airflow' },
          {
            group: 'Métodos',
            items: 'Experimentación · Pronóstico · Cohortes',
          },
        ],
        links: [
          { label: 'linkedin.com/in/crestrepo', url: 'https://ejemplo.com' },
          { label: 'github.com/crestrepo', url: 'https://ejemplo.com' },
        ],
        certifications: ['dbt Analytics Engineering (2023)'],
        custom: [
          {
            heading: 'Charlas',
            entries: [
              {
                title: '«Atribución sin adivinanzas»',
                detail: 'Meetup de Analítica, Bogotá, 2023',
              },
            ],
          },
        ],
      },
      cobalt: {
        name: 'Mateo Iriarte',
        role: 'Ingeniero mecánico · Producto',
        contact: 'm.iriarte@ejemplo.com · (2) 555-0163 · Santiago',
        summary:
          'Lleva hardware de consumo del concepto al molde de producción, con las conversaciones de manufacturabilidad a su cargo de principio a fin.',
        experience: [
          {
            title: 'Ingeniero mecánico II',
            org: 'Instrumentos Kestrel',
            dates: '2021-07 — Actualidad',
            bullets: [
              'Llevó dos carcasas del concepto a producción; costo unitario 27% menor.',
              'Condujo revisiones de molde con tres proveedores en dos continentes.',
            ],
          },
          {
            title: 'Ingeniero de diseño',
            org: 'Dispositivos Ardent',
            dates: '2018-05 — 2021-06',
            bullets: [
              'Análisis de tolerancias en un ensamble de 40 piezas; devoluciones 34% menos.',
              'Dirigió las pruebas de caída; aprobó 1,2 m en la primera corrida de producción.',
            ],
          },
          {
            title: 'Ingeniero de diseño, práctica a asociado',
            org: 'Herramentales Vantage',
            dates: '2016-06 — 2018-04',
            bullets: [
              'Detalló dispositivos y plantillas para una línea de 12 estaciones.',
            ],
          },
        ],
        education: [
          {
            degree: 'Ingeniería Mecánica',
            school: 'Universidad de Chile',
            dates: '2012 — 2016',
          },
        ],
        skills: [
          { group: 'CAD', items: 'SolidWorks · Creo · GD&T' },
          { group: 'Manufactura', items: 'DFM · Inyección · Chapa metálica' },
          {
            group: 'Análisis',
            items: 'FEA · Cadena de tolerancias · Prototipado',
          },
        ],
        links: [
          { label: 'linkedin.com/in/miriarte', url: 'https://ejemplo.com' },
        ],
        certifications: ['SolidWorks Professional (CSWP), 2020'],
        custom: [
          {
            heading: 'Patentes',
            entries: [
              {
                title: 'US 11.482.904 — Conjunto de cierre de carcasa',
                detail: 'Coinventor, concedida 2022',
              },
            ],
          },
        ],
      },
    },
  },
  subscribe: {
    title: 'Entérate de las novedades.',
    body: 'Notas ocasionales sobre nuevas plantillas, nuevas reglas de la guía y lo que cambió.',
    label: 'Correo electrónico',
    placeholder: 'tu@ejemplo.com',
    cta: 'Mantenme al tanto',
    note: 'Sin spam. Te das de baja en un clic, cuando quieras.',
  },
  proof: [
    {
      title: 'Pregunta en vez de inventar',
      body: 'Un chatbot rellena el hueco con algo verosímil. Esto te hace un par de preguntas y escribe solo lo que confirmaste: nada se infiere, se redondea ni se rellena para que un requisito parezca cumplido.',
    },
    {
      title: 'Te dice lo que no pudo respaldar',
      body: 'Si la oferta pide algo que no has evidenciado, te lo señala y lo deja fuera: decides tú qué agregar, en vez de descubrir un invento en una entrevista.',
    },
    {
      title: 'Las reglas que aplica están publicadas',
      body: 'Dieciocho reglas en siete dimensiones, cada una con su porqué y sus fuentes. El mismo reglamento que recibe el redactor es el que puedes leer tú.',
    },
  ],
  footerColumns: [
    {
      title: 'Producto',
      links: [
        { text: 'Por qué adaptar', href: '/es#problema' },
        { text: 'Cómo funciona', href: '/es#como' },
        { text: 'Precios', href: '/es#precios' },
        { text: 'Preguntas', href: '/es#faq' },
        { text: 'Blog', href: '/es/blog' },
      ],
    },
    {
      title: 'Empezar',
      links: [
        { text: 'Abrir la app', href: '%APP_URL%?from=footer' },
        { text: 'Adaptar un currículum gratis', href: '%APP_URL%?from=footer' },
        { text: 'Afiliados', href: '/es/afiliados' },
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
    mostPopular: 'Más popular',
    noSubscription: 'Sin suscripción',
    everythingIn: (plan) => `Todo lo de ${plan}, más`,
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
      'Sin tarjeta · Listo en unos 10 minutos · Tus datos no entrenan ningún modelo',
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
