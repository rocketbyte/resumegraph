import type { TemplatePreview } from './types.js';

/**
 * The Spanish gallery's candidates: their own people, not translations. A
 * candidate reads as a template the moment their name and employer come from
 * another language; the keys match the English file, the people need not.
 */
export const PREVIEWS_ES: Record<string, TemplatePreview> = {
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
    links: [{ label: 'linkedin.com/in/vocampo', url: 'https://ejemplo.com' }],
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
    certifications: ['APICS CSCP (2019)', 'Lean Six Sigma, Black Belt (2017)'],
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
        bullets: ['Reporte semanal de categoría para seis cuentas nacionales.'],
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
  ivy: {
    name: 'Lucía Fernández',
    role: 'Abogada corporativa',
    contact: 'lucia.fernandez@example.com · +34 91 555 0147 · Madrid',
    summary:
      'Abogada corporativa que asesora a empresas en crecimiento en rondas de inversión, fusiones y contratos.',
    experience: [
      {
        title: 'Asociada sénior',
        org: 'Ibáñez & Soler Abogados',
        dates: '2020-09 — Actual',
        bullets: [
          'Dirigió la due diligence de 12 adquisiciones por 800 M€.',
          'Redactó el manual de contratos SaaS del despacho.',
        ],
      },
      {
        title: 'Asociada',
        org: 'Vela Legal',
        dates: '2017-09 — 2020-08',
        bullets: ['Cerró más de 30 rondas de inversión.'],
      },
      {
        title: 'Pasante',
        org: 'Tribunal Supremo',
        dates: '2016-09 — 2017-08',
        bullets: ['Preparó informes sobre litigios mercantiles.'],
      },
    ],
    education: [
      {
        degree: 'Máster en Abogacía',
        school: 'Universidad Complutense',
        dates: '2014 — 2016',
      },
    ],
    skills: [
      { group: 'Práctica', items: 'Fusiones · Inversión · Contratos' },
      { group: 'Sectores', items: 'SaaS · Fintech · Salud' },
      { group: 'Idiomas', items: 'Español · Inglés' },
    ],
    links: [
      { label: 'linkedin.com/in/luciafernandez', url: 'https://example.com' },
    ],
    certifications: ['Colegio de Abogados de Madrid (2016)'],
    custom: [
      {
        heading: 'Pro bono',
        entries: [{ title: 'Clínica jurídica para pymes', detail: '' }],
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
    links: [{ label: 'linkedin.com/in/miriarte', url: 'https://ejemplo.com' }],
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
  classic: {
    name: 'Mariana Rojas',
    role: 'Gerente de marketing',
    contact: 'mariana.rojas@example.com · +57 1 555 0161 · Bogotá',
    summary:
      'Gerente de marketing que hace crecer el pipeline B2B con contenido, email y búsqueda pagada.',
    experience: [
      {
        title: 'Gerente de marketing',
        org: 'Andes Software',
        dates: '2021-02 — Actual',
        bullets: [
          'Aumentó 64 % el pipeline generado por marketing.',
          'Rehízo los correos de nutrición; demos +38 %.',
        ],
      },
      {
        title: 'Líder de contenido',
        org: 'Café Media',
        dates: '2018-05 — 2021-01',
        bullets: ['Lanzó un boletín con 40.000 lectores.'],
      },
      {
        title: 'Coordinadora de marketing',
        org: 'Tienda Norte',
        dates: '2016-06 — 2018-04',
        bullets: ['Gestionó búsqueda pagada con 30.000 USD al mes.'],
      },
    ],
    education: [
      {
        degree: 'Comunicación Social',
        school: 'Universidad Javeriana',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      { group: 'Canales', items: 'Búsqueda pagada · Email · Contenido' },
      { group: 'Herramientas', items: 'HubSpot · GA4 · Figma' },
      { group: 'Análisis', items: 'Atribución · Pruebas A/B' },
    ],
    links: [{ label: 'marianarojas.co', url: 'https://example.com' }],
    certifications: ['Certificación de Google Ads (2023)'],
    custom: [
      {
        heading: 'Conferencias',
        entries: [{ title: 'Cumbre de Marketing B2B', detail: '2024' }],
      },
    ],
  },
  compact: {
    name: 'Diego Hernández',
    role: 'Ingeniero de software',
    contact:
      'diego.hernandez@example.com · +52 55 5555 0118 · Ciudad de México',
    summary:
      'Ingeniero backend que construye APIs y flujos de datos fiables para productos de alto tráfico.',
    experience: [
      {
        title: 'Ingeniero de software sénior',
        org: 'Salud Digital MX',
        dates: '2021-04 — Actual',
        bullets: [
          'Bajó la latencia p95 de la API de 420 ms a 90 ms.',
          'Lideró la facturación basada en eventos.',
        ],
      },
      {
        title: 'Ingeniero de software',
        org: 'Apps Pacífico',
        dates: '2018-07 — 2021-03',
        bullets: ['Construyó la sincronización para 2 M de dispositivos.'],
      },
      {
        title: 'Desarrollador junior',
        org: 'Laboratorio Sur',
        dates: '2016-09 — 2018-06',
        bullets: ['Automatizó despliegues: de 2 h a 10 min.'],
      },
    ],
    education: [
      {
        degree: 'Ingeniería en Computación',
        school: 'UNAM',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      { group: 'Lenguajes', items: 'Go · TypeScript · Python' },
      { group: 'Datos', items: 'PostgreSQL · Kafka · Redis' },
      { group: 'Nube', items: 'AWS · Terraform · Docker' },
    ],
    links: [{ label: 'github.com/dhernandez', url: 'https://example.com' }],
    certifications: ['AWS Solutions Architect (2022)'],
    custom: [
      {
        heading: 'Código abierto',
        entries: [{ title: 'Mantenedor de una librería de Go', detail: '' }],
      },
    ],
  },
  timeline: {
    name: 'Rodrigo Morales',
    role: 'Jefe de proyectos de construcción',
    contact: 'rodrigo.morales@example.com · +56 2 2555 0190 · Santiago',
    summary:
      'Jefe de proyectos que entrega obras comerciales a tiempo y dentro del presupuesto.',
    experience: [
      {
        title: 'Jefe de proyectos sénior',
        org: 'Constructora Cordillera',
        dates: '2020-01 — Actual',
        bullets: [
          'Entregó un campus de oficinas de 45 M USD dos semanas antes.',
          'Redujo 22 % los cambios de obra.',
        ],
      },
      {
        title: 'Jefe de proyectos',
        org: 'Obras Pacífico',
        dates: '2016-06 — 2019-12',
        bullets: ['Gestionó 9 locales comerciales en tres regiones.'],
      },
      {
        title: 'Ingeniero de obra',
        org: 'Harper Ingeniería',
        dates: '2014-06 — 2016-05',
        bullets: ['Coordinó consultas y entregas para un hospital.'],
      },
    ],
    education: [
      {
        degree: 'Ingeniería en Construcción',
        school: 'Universidad Católica de Chile',
        dates: '2009 — 2014',
      },
    ],
    skills: [
      { group: 'Gestión', items: 'Planificación · Presupuesto · Riesgos' },
      { group: 'Herramientas', items: 'Procore · MS Project · AutoCAD' },
      { group: 'Seguridad', items: 'Prevención de riesgos · Auditorías' },
    ],
    links: [{ label: 'linkedin.com/in/rmorales', url: 'https://example.com' }],
    certifications: ['PMP (2019)'],
    custom: [
      {
        heading: 'Voluntariado',
        entries: [{ title: 'Techo Chile', detail: 'jefe de cuadrilla' }],
      },
    ],
  },
  stylish: {
    name: 'Julián Álvarez',
    role: 'Diseñador UX',
    contact: 'julian.alvarez@example.com · +34 93 555 0133 · Barcelona',
    summary:
      'Diseñador UX que convierte la investigación en flujos simples y accesibles.',
    experience: [
      {
        title: 'Diseñador UX sénior',
        org: 'Paquete & Co',
        dates: '2021-05 — Actual',
        bullets: [
          'Rediseñó el pago: finalización del 61 % al 74 %.',
          'Creó una librería de componentes accesible.',
        ],
      },
      {
        title: 'Diseñador UX',
        org: 'Salud Bloom',
        dates: '2018-09 — 2021-04',
        bullets: ['Hizo 60 pruebas de usabilidad para una app de pacientes.'],
      },
      {
        title: 'Diseñador UI',
        org: 'Estudio Cometa',
        dates: '2016-06 — 2018-08',
        bullets: ['Diseñó apps para 12 clientes.'],
      },
    ],
    education: [
      { degree: 'Grado en Diseño', school: 'Elisava', dates: '2012 — 2016' },
    ],
    skills: [
      { group: 'Diseño', items: 'Figma, Prototipado, Sistemas de diseño' },
      { group: 'Investigación', items: 'Entrevistas, Pruebas de usabilidad' },
      { group: 'Accesibilidad', items: 'WCAG, Lectores de pantalla' },
    ],
    links: [{ label: 'julianalvarez.design', url: 'https://example.com' }],
    certifications: ['Certificación UX de NN/g (2022)'],
    custom: [
      {
        heading: 'Mentoría',
        entries: [{ title: 'Mentor en ADPList', detail: '' }],
      },
    ],
  },
  modern: {
    name: 'Sofía Castillo',
    role: 'Ejecutiva de cuentas',
    contact: 'sofia.castillo@example.com · +54 11 5555 0126 · Buenos Aires',
    summary:
      'Ejecutiva de cuentas que cierra acuerdos con empresas medianas con un enfoque consultivo.',
    experience: [
      {
        title: 'Ejecutiva de cuentas sénior',
        org: 'Analítica Sur',
        dates: '2021-03 — Actual',
        bullets: [
          'Cerró 3,2 M USD en nuevos ingresos anuales, 128 % de la cuota.',
          'Acortó el ciclo de venta de 74 a 51 días.',
        ],
      },
      {
        title: 'Ejecutiva de cuentas',
        org: 'Nube CRM',
        dates: '2018-08 — 2021-02',
        bullets: ['Sumó 42 clientes nuevos en dos años.'],
      },
      {
        title: 'Representante de desarrollo de ventas',
        org: 'Herramientas Río',
        dates: '2016-07 — 2018-07',
        bullets: ['Agendó más de 300 reuniones calificadas.'],
      },
    ],
    education: [
      {
        degree: 'Licenciatura en Economía',
        school: 'Universidad de Buenos Aires',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      { group: 'Ventas', items: 'MEDDICC · Negociación · Pronóstico' },
      { group: 'Herramientas', items: 'Salesforce · Gong · Outreach' },
      { group: 'Mercados', items: 'Empresas medianas · SaaS' },
    ],
    links: [
      { label: 'linkedin.com/in/sofiacastillo', url: 'https://example.com' },
    ],
    certifications: ['MEDDICC Certified (2022)'],
    custom: [
      {
        heading: 'Premios',
        entries: [{ title: 'Club del Presidente', detail: '2022 y 2023' }],
      },
    ],
  },
  creative: {
    name: 'Renata Silva',
    role: 'Diseñadora de marca',
    contact: 'renata.silva@example.com · +51 1 555 0172 · Lima',
    summary:
      'Diseñadora de marca que crea identidades coherentes del logotipo al lanzamiento.',
    experience: [
      {
        title: 'Diseñadora de marca sénior',
        org: 'Andina Outdoor',
        dates: '2020-10 — Actual',
        bullets: [
          'Lideró un cambio de marca en 140 tiendas.',
          'Escribió las guías de 3 submarcas.',
        ],
      },
      {
        title: 'Diseñadora gráfica',
        org: 'Agencia Norte',
        dates: '2017-06 — 2020-09',
        bullets: ['Diseñó campañas para más de 20 marcas.'],
      },
      {
        title: 'Diseñadora junior',
        org: 'Imprenta Tigre',
        dates: '2015-07 — 2017-05',
        bullets: ['Maquetó 40 libros y catálogos.'],
      },
    ],
    education: [
      {
        degree: 'Diseño Gráfico',
        school: 'Toulouse Lautrec',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      { group: 'Marca', items: 'Identidad, Tipografía, Empaques' },
      { group: 'Herramientas', items: 'Illustrator, InDesign, Figma' },
      { group: 'Animación', items: 'After Effects, Lottie' },
    ],
    links: [{ label: 'renatasilva.studio', url: 'https://example.com' }],
    certifications: ['Adobe Certified Professional (2021)'],
    custom: [
      {
        heading: 'Premios',
        entries: [{ title: 'Bienal de Diseño de Lima', detail: '2023' }],
      },
    ],
  },
  contemporary: {
    name: 'Paula Méndez',
    role: 'Business Partner de RR. HH.',
    contact: 'paula.mendez@example.com · +598 2 555 0158 · Montevideo',
    summary:
      'Business partner de RR. HH. que ayuda a líderes de ingeniería y ventas a contratar, desarrollar y retener talento.',
    experience: [
      {
        title: 'Business Partner de RR. HH.',
        org: 'Robótica Faro',
        dates: '2021-01 — Actual',
        bullets: [
          'Bajó la rotación del primer año del 24 % al 13 %.',
          'Diseñó la carrera profesional de 180 ingenieros.',
        ],
      },
      {
        title: 'Generalista de RR. HH.',
        org: 'Banco Faro',
        dates: '2018-03 — 2020-12',
        bullets: ['Gestionó la incorporación de 250 personas al año.'],
      },
      {
        title: 'Coordinadora de selección',
        org: 'Puerto Talento',
        dates: '2016-06 — 2018-02',
        bullets: ['Agendó más de 1.500 entrevistas.'],
      },
    ],
    education: [
      {
        degree: 'Licenciatura en Psicología',
        school: 'Universidad de la República',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      {
        group: 'Personas',
        items: 'Desempeño · Compensación · Relaciones laborales',
      },
      { group: 'Talento', items: 'Planificación · Selección' },
      { group: 'Sistemas', items: 'Workday · Lattice · Greenhouse' },
    ],
    links: [
      { label: 'linkedin.com/in/paulamendez', url: 'https://example.com' },
    ],
    certifications: ['SHRM-CP (2020)'],
    custom: [
      {
        heading: 'Comunidad',
        entries: [{ title: 'Mujeres en RR. HH. Uruguay', detail: '' }],
      },
    ],
  },
  elegant: {
    name: 'Gabriel Rivas',
    role: 'Analista financiero',
    contact: 'gabriel.rivas@example.com · +593 2 555 0112 · Quito',
    summary:
      'Analista financiero que construye pronósticos y modelos para la planificación de la dirección.',
    experience: [
      {
        title: 'Analista financiero sénior',
        org: 'Banco Cumbre',
        dates: '2021-06 — Actual',
        bullets: [
          'Construyó el modelo a 3 años de una inversión de 120 M USD.',
          'Redujo el cierre mensual de reportes de 8 días a 3.',
        ],
      },
      {
        title: 'Analista financiero',
        org: 'Energía Andina',
        dates: '2018-07 — 2021-05',
        bullets: ['Pronosticó el capex de 14 proyectos con un 4 % de error.'],
      },
      {
        title: 'Practicante de FP&A',
        org: 'Comercial Quito',
        dates: '2017-06 — 2017-08',
        bullets: ['Automatizó los reportes semanales de ventas.'],
      },
    ],
    education: [
      {
        degree: 'Ingeniería Financiera',
        school: 'Universidad San Francisco de Quito',
        dates: '2014 — 2018',
      },
    ],
    skills: [
      { group: 'Finanzas', items: 'FP&A · Modelos · Valoración' },
      { group: 'Herramientas', items: 'Excel · SQL · Tableau' },
      { group: 'Reportes', items: 'Directorio · Variaciones' },
    ],
    links: [{ label: 'linkedin.com/in/grivas', url: 'https://example.com' }],
    certifications: ['CFA Nivel II (2022)'],
    custom: [
      {
        heading: 'Liderazgo',
        entries: [{ title: 'Mentor de Finanzas Jóvenes', detail: '' }],
      },
    ],
  },
  'double-column': {
    name: 'Javier Torres',
    role: 'Profesor de ciencias de secundaria',
    contact: 'javier.torres@example.com · +34 96 555 0145 · Valencia',
    summary:
      'Profesor de ciencias que hace la química práctica y ayuda a cada alumno a aprobar.',
    experience: [
      {
        title: 'Profesor de ciencias',
        org: 'IES Lluís Vives',
        dates: '2019-09 — Actual',
        bullets: [
          'Subió el aprobado en química del 58 % al 81 %.',
          'Fundó un club de robótica con 35 alumnos.',
        ],
      },
      {
        title: 'Profesor de ciencias',
        org: 'Colegio San José',
        dates: '2016-09 — 2019-06',
        bullets: ['Creó un plan de laboratorio adoptado en la red.'],
      },
      {
        title: 'Profesor en prácticas',
        org: 'Conselleria de Educación',
        dates: '2015-09 — 2016-06',
        bullets: ['Impartió 5 grupos de biología.'],
      },
    ],
    education: [
      {
        degree: 'Máster en Profesorado',
        school: 'Universitat de València',
        dates: '2014 — 2016',
      },
    ],
    skills: [
      { group: 'Docencia', items: 'Química · Biología · Bachillerato' },
      { group: 'Aula', items: 'Atención a la diversidad · Evaluación' },
      { group: 'Herramientas', items: 'Google Classroom · PhET' },
    ],
    links: [{ label: 'linkedin.com/in/jtorres', url: 'https://example.com' }],
    certifications: ['Oposición de Secundaria (2016)'],
    custom: [
      {
        heading: 'Premios',
        entries: [{ title: 'Premio a la innovación docente', detail: '2023' }],
      },
    ],
  },
  'elegant-logos': {
    name: 'Daniela Pérez',
    role: 'Gerente de éxito del cliente',
    contact: 'daniela.perez@example.com · +506 2555 0164 · San José',
    summary:
      'Gerente de éxito del cliente que convierte la incorporación en renovaciones y crecimiento.',
    experience: [
      {
        title: 'Gerente de éxito del cliente',
        org: 'Órbita RR. HH.',
        dates: '2021-02 — Actual',
        bullets: [
          'Mantuvo la retención bruta en 96 % en 70 cuentas.',
          'Hizo crecer 41 % los ingresos por expansión.',
        ],
      },
      {
        title: 'Especialista de incorporación',
        org: 'Pago Creciente',
        dates: '2018-05 — 2021-01',
        bullets: ['Bajó el tiempo al primer valor de 30 a 12 días.'],
      },
      {
        title: 'Especialista de soporte',
        org: 'Mesa Arce',
        dates: '2016-08 — 2018-04',
        bullets: ['Mantuvo la satisfacción por encima del 95 %.'],
      },
    ],
    education: [
      {
        degree: 'Administración de Empresas',
        school: 'Universidad de Costa Rica',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      { group: 'Éxito', items: 'Incorporación · Renovaciones · QBR' },
      { group: 'Herramientas', items: 'Gainsight · Zendesk · Salesforce' },
      { group: 'Datos', items: 'Salud de cuentas · SQL' },
    ],
    links: [
      { label: 'linkedin.com/in/danielaperez', url: 'https://example.com' },
    ],
    certifications: ['Certified CSM, SuccessCOACHING (2021)'],
    custom: [
      {
        heading: 'Comunidad',
        entries: [{ title: 'Encuentro CS San José', detail: 'coorganizadora' }],
      },
    ],
  },
  'double-column-logos': {
    name: 'Elena Navarro',
    role: 'Farmacéutica clínica',
    contact: 'elena.navarro@example.com · +34 95 555 0187 · Sevilla',
    summary:
      'Farmacéutica clínica que mejora la seguridad de los medicamentos en hospitalización.',
    experience: [
      {
        title: 'Farmacéutica clínica',
        org: 'Hospital Virgen del Mar',
        dates: '2020-07 — Actual',
        bullets: [
          'Redujo 30 % los eventos adversos con un nuevo protocolo.',
          'Lideró el programa de antibióticos en 3 unidades.',
        ],
      },
      {
        title: 'Farmacéutica adjunta',
        org: 'Clínica Giralda',
        dates: '2017-07 — 2020-06',
        bullets: ['Validó más de 400 órdenes por turno.'],
      },
      {
        title: 'Residente de farmacia',
        org: 'Hospital Macarena',
        dates: '2016-07 — 2017-06',
        bullets: ['Rotó por UCI, oncología y urgencias.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Farmacia',
        school: 'Universidad de Sevilla',
        dates: '2011 — 2016',
      },
    ],
    skills: [
      {
        group: 'Clínica',
        items: 'Antibióticos, Dosificación, Anticoagulación',
      },
      { group: 'Seguridad', items: 'Conciliación, Auditorías' },
      { group: 'Sistemas', items: 'Farmatools, Pyxis' },
    ],
    links: [{ label: 'linkedin.com/in/enavarro', url: 'https://example.com' }],
    certifications: ['Especialista en Farmacia Hospitalaria (2020)'],
    custom: [
      {
        heading: 'Docencia',
        entries: [{ title: 'Tutora de 20 estudiantes', detail: '' }],
      },
    ],
  },
  polished: {
    name: 'Martina Suárez',
    role: 'Chef ejecutiva',
    contact: 'martina.suarez@example.com · +52 33 5555 0129 · Guadalajara',
    summary:
      'Chef ejecutiva que dirige cocinas de temporada con costos ajustados y equipos contentos.',
    experience: [
      {
        title: 'Chef ejecutiva',
        org: 'Casa Marea',
        dates: '2020-04 — Actual',
        bullets: [
          'Bajó el costo de alimentos del 34 % al 28 % de las ventas.',
          'Dirigió a 22 personas en dos cambios de carta al año.',
        ],
      },
      {
        title: 'Sous chef',
        org: 'La Arboleda',
        dates: '2017-03 — 2020-03',
        bullets: ['Dirigió servicios de 300 cubiertos por noche.'],
      },
      {
        title: 'Cocinera de línea',
        org: 'Osteria Azul',
        dates: '2014-06 — 2017-02',
        bullets: ['Trabajó en todas las estaciones.'],
      },
    ],
    education: [
      {
        degree: 'Gastronomía',
        school: 'Instituto Culinario de México',
        dates: '2012 — 2014',
      },
    ],
    skills: [
      { group: 'Cocina', items: 'Diseño de carta · Costeo · Carnicería' },
      { group: 'Liderazgo', items: 'Selección · Formación · Turnos' },
      { group: 'Seguridad', items: 'HACCP · Distintivo H' },
    ],
    links: [{ label: 'casamarea.example.com', url: 'https://example.com' }],
    certifications: ['Distintivo H (2023)'],
    custom: [
      {
        heading: 'Prensa',
        entries: [
          { title: 'Mejor restaurante nuevo', detail: 'Guía Gourmet 2022' },
        ],
      },
    ],
  },
  ledger: {
    name: 'Ignacio Barrios',
    role: 'Asociado de banca de inversión',
    contact: 'i.barrios@ejemplo.com · (55) 5555-0193 · Ciudad de México',
    summary:
      'Asociado en fusiones y adquisiciones del mercado medio, con nueve operaciones cerradas en industria y servicios. Construye los modelos y lleva la due diligence de principio a fin.',
    experience: [
      {
        title: 'Asociado, M&A',
        org: 'Banca Altamira · CDMX',
        dates: '2022-07 — Actualidad',
        bullets: [
          'Llevó el modelo y la due diligence de cinco ventas cerradas por US$900 M.',
          'Rehízo la plantilla de LBO del equipo; el primer borrador sale en dos días, no en cuatro.',
        ],
      },
      {
        title: 'Analista, Industria',
        org: 'Valdés & Ortega · Monterrey',
        dates: '2020-07 — 2022-06',
        bullets: ['Valoraciones y modelos de fusión para 12 mandatos.'],
      },
      {
        title: 'Analista en prácticas',
        org: 'Capital Sierra · Monterrey',
        dates: '2019-06 — 2019-08',
        bullets: ['Filtró 150 empresas objetivo para una consolidación.'],
      },
    ],
    education: [
      {
        degree: 'Licenciatura en Finanzas',
        school: 'ITAM',
        dates: '2015 — 2020',
      },
    ],
    skills: [
      {
        group: 'Modelos',
        items: 'LBO · DCF · Fusiones',
      },
      {
        group: 'Herramientas',
        items: 'Excel · Capital IQ · Bloomberg',
      },
      {
        group: 'Operaciones',
        items: 'Due diligence · Memorandos · Compradores',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/ibarrios',
        url: 'https://example.com',
      },
    ],
    certifications: ['Candidato CFA nivel II'],
    custom: [
      {
        heading: 'Operaciones',
        entries: [
          {
            title: 'Proyecto Cobre',
            detail: 'Venta de un grupo de envases por US$300 M',
          },
        ],
      },
    ],
  },
  terminal: {
    name: 'Pablo Etxeberria',
    role: 'Ingeniero de fiabilidad (SRE)',
    contact: 'p.etxeberria@ejemplo.com · 655 555 137 · Bilbao',
    summary:
      'SRE que mantiene los servicios de pago al 99,99 %. Escribe los runbooks, cuida las guardias y convierte cada incidente en un arreglo que dura.',
    experience: [
      {
        title: 'SRE sénior',
        org: 'Pagonet · Bilbao',
        dates: '2021-05 — Actualidad',
        bullets: [
          'Subió la disponibilidad del checkout del 99,92 % al 99,99 % en cuatro trimestres.',
          'Bajó los avisos por semana de guardia de 28 a 5 retirando alertas ruidosas.',
        ],
        tech: 'Kubernetes · Terraform · Go · Prometheus',
      },
      {
        title: 'Ingeniero de plataforma',
        org: 'Nubelia · Madrid',
        dates: '2018-09 — 2021-04',
        bullets: ['Llevó 120 servicios a un único pipeline de despliegue.'],
        tech: 'AWS · ArgoCD · Python',
      },
      {
        title: 'Administrador de sistemas',
        org: 'Ibaia Labs · San Sebastián',
        dates: '2016-06 — 2018-08',
        bullets: ['Automatizó el montaje de servidores con Ansible.'],
        tech: 'Linux · Ansible · Bash',
      },
    ],
    education: [
      {
        degree: 'Grado en Ingeniería Informática',
        school: 'Universidad del País Vasco',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      {
        group: 'Infraestructura',
        items: 'Kubernetes · Terraform · AWS',
      },
      {
        group: 'Observabilidad',
        items: 'Prometheus · Grafana · OpenTelemetry',
      },
      {
        group: 'Lenguajes',
        items: 'Go · Python · Bash',
      },
    ],
    links: [
      {
        label: 'github.com/petxeberria',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Kubernetes Administrator (2023)'],
    custom: [
      {
        heading: 'Charlas',
        entries: [
          {
            title: 'Codemotion Madrid',
            detail: 'La alerta que nadie lee, 2024',
          },
        ],
      },
    ],
  },
  poster: {
    name: 'Lola Garrido',
    role: 'Redactora creativa sénior',
    contact: 'lola.garrido@ejemplo.com · 611 555 164 · Madrid',
    summary:
      'Redactora creativa para marcas de consumo, entre el titular y los datos. Campañas que se leen bien y mueven las cifras.',
    experience: [
      {
        title: 'Redactora creativa sénior',
        org: 'Estudio Faro · Madrid',
        dates: '2021-02 — Actualidad',
        bullets: [
          'Escribió la campaña de relanzamiento de una marca de zumos; la prueba subió un 34 % en el primer trimestre.',
          'Redactora principal de tres anuncios nacionales de televisión.',
        ],
      },
      {
        title: 'Redactora creativa',
        org: 'Agencia Norte · Valencia',
        dates: '2018-04 — 2021-01',
        bullets: ['Web y email para 10 clientes de retail.'],
      },
      {
        title: 'Redactora júnior',
        org: 'Salitre Creativos · Valencia',
        dates: '2016-07 — 2018-03',
        bullets: ['Bautizó dos líneas de producto aún a la venta.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Periodismo',
        school: 'Universidad Complutense de Madrid',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      {
        group: 'Escritura',
        items: 'Titulares · Guiones · Naming',
      },
      {
        group: 'Canales',
        items: 'TV · Redes · Email',
      },
      {
        group: 'Herramientas',
        items: 'Figma · Notion · Google Ads',
      },
    ],
    links: [
      {
        label: 'lolagarrido.ejemplo.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certificación de Búsqueda de Google Ads (2023)'],
    custom: [
      {
        heading: 'Premios',
        entries: [
          {
            title: 'Premios El Sol',
            detail: 'Plata, campaña integrada 2023',
          },
        ],
      },
    ],
  },
  tiles: {
    name: 'Carolina Vidal',
    role: 'Gerente de producto',
    contact: 'c.vidal@ejemplo.com · (1) 555-0118 · Bogotá',
    summary:
      'Gerente de producto en herramientas de flujo de trabajo B2B. Convierte entrevistas con clientes en hojas de ruta que el equipo comparte y entrega en pasos pequeños y medidos.',
    experience: [
      {
        title: 'Gerente de producto sénior',
        org: 'Tramita · Bogotá',
        dates: '2021-08 — Actualidad',
        bullets: [
          'Lanzó las aprobaciones; el 39 % de los equipos de pago las adoptó en dos meses.',
          'Hace 50 entrevistas con clientes por trimestre y montó el repositorio de investigación.',
        ],
        tech: 'Amplitude · Jira · Figma',
      },
      {
        title: 'Gerente de producto',
        org: 'Pliego · Medellín',
        dates: '2019-03 — 2021-07',
        bullets: ['Rehízo el onboarding; la activación pasó del 20 % al 33 %.'],
        tech: 'Mixpanel · Linear',
      },
      {
        title: 'Analista de negocio',
        org: 'Consultora Arco · Bogotá',
        dates: '2017-06 — 2019-02',
        bullets: ['Mapeó procesos para cuatro clientes SaaS.'],
        tech: 'SQL · Excel',
      },
    ],
    education: [
      {
        degree: 'Ingeniería Industrial',
        school: 'Universidad de los Andes',
        dates: '2012 — 2017',
      },
    ],
    skills: [
      {
        group: 'Producto',
        items: 'Hojas de ruta · Descubrimiento · Precios',
      },
      {
        group: 'Datos',
        items: 'SQL · Amplitude · Pruebas A/B',
      },
      {
        group: 'Entrega',
        items: 'Scrum · Especificaciones · Lanzamientos',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/carolinavidal',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Scrum Product Owner (2022)'],
    custom: [
      {
        heading: 'Logros',
        entries: [
          {
            title: 'Lanzamiento de aprobaciones',
            detail: '39 % de adopción en ocho semanas',
          },
        ],
      },
    ],
  },
  regent: {
    name: 'Beatriz Montalvo',
    role: 'Asistente de dirección general',
    contact: 'b.montalvo@ejemplo.com · 622 555 152 · Barcelona',
    summary:
      'Asistente de dirección general desde hace doce años. Agendas entre husos horarios, logística del consejo y los detalles que nadie más ve.',
    experience: [
      {
        title: 'Asistente del consejero delegado',
        org: 'Grupo Albor · Barcelona',
        dates: '2019-01 — Actualidad',
        bullets: [
          'Lleva la agenda, los viajes y cuatro consejos al año del consejero delegado.',
          'Rehízo la preparación de la documentación del consejo; sale una semana antes cada trimestre.',
        ],
      },
      {
        title: 'Asistente de dirección',
        org: 'Roca & Puig Abogados · Barcelona',
        dates: '2015-03 — 2018-12',
        bullets: ['Apoyo a dos socios directores y sus equipos.'],
      },
      {
        title: 'Coordinadora de oficina',
        org: 'Fundación Marina · Girona',
        dates: '2012-06 — 2015-02',
        bullets: ['Gestionó la oficina de 35 personas.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Comunicación',
        school: 'Universitat Pompeu Fabra',
        dates: '2008 — 2012',
      },
    ],
    skills: [
      {
        group: 'Coordinación',
        items: 'Agendas · Viajes · Eventos',
      },
      {
        group: 'Gobierno',
        items: 'Actas · Documentación del consejo',
      },
      {
        group: 'Herramientas',
        items: 'Outlook · SAP Concur · DocuSign',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/bmontalvo',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certificado en Asistencia de Dirección (2021)'],
    custom: [
      {
        heading: 'Idiomas',
        entries: [
          {
            title: 'Inglés',
            detail: 'C1, uso profesional',
          },
        ],
      },
    ],
  },
  gazette: {
    name: 'Esteban Quiroga',
    role: 'Periodista de investigación',
    contact: 'e.quiroga@ejemplo.com · (11) 5555-0181 · Buenos Aires',
    summary:
      'Periodista que cubre la legislatura y el dinero público. Lee el presupuesto para que los lectores no tengan que hacerlo y sigue los registros hasta que la historia se sostiene.',
    experience: [
      {
        title: 'Periodista de investigación',
        org: 'Diario del Plata · Buenos Aires',
        dates: '2019-09 — Actualidad',
        bullets: [
          'Publicó una serie sobre contratos que llevó a una auditoría y dos renuncias.',
          'Creó el registro de pedidos de acceso a la información que hoy usa la redacción.',
        ],
      },
      {
        title: 'Redactor de ciudad',
        org: 'La Voz de Rosario · Rosario',
        dates: '2016-05 — 2019-08',
        bullets: [
          'Cubrió escuelas y gobierno provincial, cinco notas por semana.',
        ],
      },
      {
        title: 'Becario de redacción',
        org: 'Colectivo Prensa · Córdoba',
        dates: '2015-06 — 2016-04',
        bullets: ['Verificó datos de reportajes largos.'],
      },
    ],
    education: [
      {
        degree: 'Maestría en Periodismo',
        school: 'Universidad de San Andrés',
        dates: '2014 — 2015',
      },
    ],
    skills: [
      {
        group: 'Reportería',
        items: 'Acceso a la información · Entrevistas · Datos',
      },
      {
        group: 'Datos',
        items: 'Excel · SQL · Datawrapper',
      },
      {
        group: 'Escritura',
        items: 'Crónica · Explicativos · Edición',
      },
    ],
    links: [
      {
        label: 'equiroga.ejemplo.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Taller de periodismo de datos (2020)'],
    custom: [
      {
        heading: 'Premios',
        entries: [
          {
            title: 'Premio ADEPA',
            detail: 'Periodismo de investigación, 2023',
          },
        ],
      },
    ],
  },
  sandstone: {
    name: 'Alba Serrano',
    role: 'Educadora infantil',
    contact: 'alba.serrano@ejemplo.com · 633 555 126 · Sevilla',
    summary:
      'Maestra titular de aulas de infantil de dieciocho niños. Aprendizaje a través del juego, observación atenta y familias que saben qué hizo hoy su hijo.',
    experience: [
      {
        title: 'Maestra titular de infantil',
        org: 'Colegio Los Olivos · Sevilla',
        dates: '2020-09 — Actualidad',
        bullets: [
          'Lleva un aula de 18 niños y dos auxiliares; la preparación para primaria subió un 17 %.',
          'Puso en marcha un portafolio digital para familias que ya usan todas las aulas.',
        ],
      },
      {
        title: 'Maestra auxiliar',
        org: 'Escuela Infantil Girasol · Sevilla',
        dates: '2017-09 — 2020-07',
        bullets: [
          'Planificó el rincón de lectura diario para niños de tres años.',
        ],
      },
      {
        title: 'Monitora de campamento',
        org: 'Campamento Río Verde · Huelva',
        dates: '2015-06 — 2017-08',
        bullets: ['Actividades al aire libre para 30 niños.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Educación Infantil',
        school: 'Universidad de Sevilla',
        dates: '2013 — 2017',
      },
    ],
    skills: [
      {
        group: 'Docencia',
        items: 'Juego · Lectoescritura · Evaluación',
      },
      {
        group: 'Cuidado',
        items: 'Inclusión · Convivencia',
      },
      {
        group: 'Familias',
        items: 'Tutorías · Portafolios',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/albaserrano',
        url: 'https://example.com',
      },
    ],
    certifications: ['Primeros auxilios pediátricos (2024)'],
    custom: [
      {
        heading: 'Voluntariado',
        entries: [
          {
            title: 'Biblioteca de Triana',
            detail: 'Cuentacuentos de los sábados, desde 2019',
          },
        ],
      },
    ],
  },
  clinic: {
    name: 'Rafael Cordero',
    role: 'Fisioterapeuta',
    contact: 'r.cordero@ejemplo.com · (2) 2555-0145 · Santiago de Chile',
    summary:
      'Fisioterapeuta en traumatología ambulatoria y recuperación deportiva. Planes que los pacientes cumplen, medidos sesión a sesión.',
    experience: [
      {
        title: 'Fisioterapeuta sénior',
        org: 'Clínica Movimiento · Santiago',
        dates: '2020-02 — Actualidad',
        bullets: [
          'Atiende a 55 pacientes por semana con un 93 % de planes completados.',
          'Creó el programa de vuelta al deporte tras ligamento cruzado, hoy en tres sedes.',
        ],
      },
      {
        title: 'Fisioterapeuta',
        org: 'Centro Ortopédico Andes · Santiago',
        dates: '2017-06 — 2020-01',
        bullets: ['Trató pacientes posquirúrgicos de rodilla y hombro.'],
      },
      {
        title: 'Fisioterapeuta interno',
        org: 'Hospital San Ignacio · Valparaíso',
        dates: '2016-07 — 2017-05',
        bullets: ['Rotaciones en hospitalización y neurorrehabilitación.'],
      },
    ],
    education: [
      {
        degree: 'Kinesiología',
        school: 'Universidad de Chile',
        dates: '2011 — 2016',
      },
    ],
    skills: [
      {
        group: 'Clínica',
        items: 'Terapia manual · Análisis de la marcha · Punción seca',
      },
      {
        group: 'Sistemas',
        items: 'Medilink · Epic',
      },
      {
        group: 'Atención',
        items: 'Educación al paciente · Ejercicios en casa',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/rafaelcordero',
        url: 'https://example.com',
      },
    ],
    certifications: [
      'Especialista en fisioterapia musculoesquelética',
      'Soporte vital básico (2024)',
    ],
    custom: [
      {
        heading: 'Docencia',
        entries: [
          {
            title: 'Tutor clínico',
            detail: 'Siete estudiantes desde 2021',
          },
        ],
      },
    ],
  },
  'index-grid': {
    name: 'Irene Castellví',
    role: 'Arquitecta',
    contact: 'irene.castellvi@ejemplo.com · 644 555 170 · Valencia',
    summary:
      'Arquitecta colegiada especializada en edificios culturales y educativos. Lleva los proyectos del concepto a la entrega dentro del presupuesto, con los planos que lo demuestran.',
    experience: [
      {
        title: 'Arquitecta de proyecto',
        org: 'Estudio Hale · Valencia',
        dates: '2020-03 — Actualidad',
        bullets: [
          'Dirigió una biblioteca de 9 M€ desde el anteproyecto hasta su apertura, dentro del presupuesto.',
          'Coordinó en Revit a un equipo de 10 consultoras.',
        ],
      },
      {
        title: 'Arquitecta',
        org: 'Taller Verso · Alicante',
        dates: '2016-09 — 2020-02',
        bullets: ['Proyectó tres ampliaciones de colegios.'],
      },
      {
        title: 'Arquitecta técnica',
        org: 'Retícula · Castellón',
        dates: '2014-07 — 2016-08',
        bullets: ['Dibujó proyectos de ejecución de vivienda.'],
      },
    ],
    education: [
      {
        degree: 'Máster en Arquitectura',
        school: 'Universitat Politècnica de València',
        dates: '2008 — 2014',
      },
    ],
    skills: [
      {
        group: 'Proyecto',
        items: 'Anteproyecto · Detalle · Normativa',
      },
      {
        group: 'Software',
        items: 'Revit · Rhino · AutoCAD',
      },
      {
        group: 'Obra',
        items: 'Dirección de obra · Pliegos · Presupuestos',
      },
    ],
    links: [
      {
        label: 'irenecastellvi.ejemplo.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Colegiada en el COACV', 'LEED Green Associate'],
    custom: [
      {
        heading: 'Proyectos',
        entries: [
          {
            title: 'Biblioteca del Carmen',
            detail: 'Cultural, 5.800 m², 2023',
          },
        ],
      },
    ],
  },
  facet: {
    name: 'Hugo Salvatierra',
    role: 'Gerente de desarrollo de negocio',
    contact: 'h.salvatierra@ejemplo.com · (55) 5555-0109 · Guadalajara',
    summary:
      'Gerente de desarrollo de negocio que abre cuentas nuevas de logística. Construye el pipeline desde cero y lo cierra, trimestre tras trimestre.',
    experience: [
      {
        title: 'Gerente de desarrollo de negocio',
        org: 'Fletemax · Guadalajara',
        dates: '2021-01 — Actualidad',
        bullets: [
          'Abrió 21 cuentas corporativas nuevas por US$5,9 M al año.',
          'Llegó al 124 % de la cuota en 2023 y al 115 % en 2024.',
        ],
      },
      {
        title: 'Ejecutivo de cuentas',
        org: 'Rutalia · Monterrey',
        dates: '2017-08 — 2020-12',
        bullets: ['Hizo crecer una cartera de 35 cuentas un 28 %.'],
      },
      {
        title: 'Representante de desarrollo de ventas',
        org: 'Carga Norte · Monterrey',
        dates: '2015-06 — 2017-07',
        bullets: ['Agendó 22 reuniones calificadas al mes.'],
      },
    ],
    education: [
      {
        degree: 'Licenciatura en Mercadotecnia',
        school: 'Tecnológico de Monterrey',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Ventas',
        items: 'Prospección · Negociación · Pronóstico',
      },
      {
        group: 'Herramientas',
        items: 'Salesforce · HubSpot · Gong',
      },
      {
        group: 'Mercados',
        items: 'Logística · Retail · Manufactura',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/hsalvatierra',
        url: 'https://example.com',
      },
    ],
    certifications: ['Challenger Sales Certified (2022)'],
    custom: [
      {
        heading: 'Logros clave',
        entries: [
          {
            title: 'Club del Presidente',
            detail: '2023 y 2024',
          },
          {
            title: 'Mayor operación',
            detail: 'US$1,6 M al año, 2024',
          },
        ],
      },
    ],
  },
  nord: {
    name: 'Nora Ibáñez',
    role: 'Científica de datos',
    contact: 'nora.ibanez@ejemplo.com · 655 555 133 · Zaragoza',
    summary:
      'Científica de datos que construye modelos de previsión y precios para marketplaces. Modelos que llegan a producción, medidos contra la decisión que cambian.',
    experience: [
      {
        title: 'Científica de datos sénior',
        org: 'Alojia · Zaragoza',
        dates: '2021-04 — Actualidad',
        bullets: [
          'Creó el modelo nocturno de precios; los ingresos de los anfitriones subieron un 6 % en un test controlado.',
          'Implantó la revisión de experimentos, obligatoria hoy en cada lanzamiento.',
        ],
        tech: 'Python · dbt · BigQuery',
      },
      {
        title: 'Científica de datos',
        org: 'Paquetín · Madrid',
        dates: '2018-07 — 2021-03',
        bullets: [
          'Previsión de demanda por región; las roturas de stock bajaron un 16 %.',
        ],
        tech: 'Python · Airflow',
      },
      {
        title: 'Analista de datos',
        org: 'Almacenes Ebro · Zaragoza',
        dates: '2016-06 — 2018-06',
        bullets: ['Informes semanales de ventas para 70 tiendas.'],
        tech: 'SQL · Tableau',
      },
    ],
    education: [
      {
        degree: 'Máster en Estadística',
        school: 'Universidad de Zaragoza',
        dates: '2014 — 2016',
      },
    ],
    skills: [
      {
        group: 'Modelos',
        items: 'Previsión · Precios · Inferencia causal',
      },
      {
        group: 'Lenguajes',
        items: 'Python · SQL · dbt',
      },
      {
        group: 'Plataformas',
        items: 'BigQuery · Airflow · Looker',
      },
    ],
    links: [
      {
        label: 'github.com/noraibanez',
        url: 'https://example.com',
      },
    ],
    certifications: ['Google Professional Data Engineer (2023)'],
    custom: [
      {
        heading: 'Publicaciones',
        entries: [
          {
            title: 'Blog técnico de Alojia',
            detail: 'Precios sin bola de cristal, 2024',
          },
        ],
      },
    ],
  },
  atelier: {
    name: 'Ximena Arriaga',
    role: 'Diseñadora de interiores',
    contact: 'x.arriaga@ejemplo.com · (55) 5555-0177 · Ciudad de México',
    summary:
      'Diseñadora de interiores para hoteles boutique y casas particulares. Espacios con carácter, entregados a tiempo y hasta la última muestra.',
    experience: [
      {
        title: 'Diseñadora de interiores sénior',
        org: 'Casa Ardiente · CDMX',
        dates: '2020-05 — Actualidad',
        bullets: [
          'Dirigió los interiores de un hotel boutique de 48 habitaciones, abierto en fecha.',
          'Creó la biblioteca de proveedores del estudio con 900 artesanos verificados.',
        ],
      },
      {
        title: 'Diseñadora de interiores',
        org: 'Taller Roma · CDMX',
        dates: '2017-02 — 2020-04',
        bullets: ['Diseñó 15 residencias del encargo a la instalación.'],
      },
      {
        title: 'Asistente de diseño',
        org: 'Interiores Lince · Puebla',
        dates: '2015-06 — 2017-01',
        bullets: ['Dibujó planos y gestionó muestras.'],
      },
    ],
    education: [
      {
        degree: 'Licenciatura en Diseño de Interiores',
        school: 'Universidad Iberoamericana',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Diseño',
        items: 'Distribución · Mobiliario · Iluminación',
      },
      {
        group: 'Software',
        items: 'AutoCAD · SketchUp · Enscape',
      },
      {
        group: 'Oficio',
        items: 'Abastecimiento · Textiles · Estilismo',
      },
    ],
    links: [
      {
        label: 'ximenaarriaga.ejemplo.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certificación en Diseño Sostenible (2022)'],
    custom: [
      {
        heading: 'Prensa',
        entries: [
          {
            title: 'AD México',
            detail: 'Finalista, hotel del año 2024',
          },
        ],
      },
    ],
  },
  blueprint: {
    name: 'Martín Echeverría',
    role: 'Ingeniero civil',
    contact: 'm.echeverria@ejemplo.com · (1) 555-0158 · Lima',
    summary:
      'Ingeniero civil colegiado que entrega proyectos viales y de drenaje para clientes públicos. Diseños que pasan la revisión a la primera y se construyen dentro del presupuesto.',
    experience: [
      {
        title: 'Ingeniero de proyecto',
        org: 'Andina Ingeniería · Lima',
        dates: '2020-01 — Actualidad',
        bullets: [
          'Entregó una mejora de drenaje de US$18 M que protege 2.500 viviendas, bajo presupuesto.',
          'Redujo las observaciones de revisión un 38 % con una lista de control compartida.',
        ],
        tech: 'Civil 3D · HEC-RAS · Bluebeam',
      },
      {
        title: 'Ingeniero civil',
        org: 'Grupo Rímac · Lima',
        dates: '2016-08 — 2019-12',
        bullets: ['Diseñó cinco ampliaciones de avenidas.'],
        tech: 'MicroStation · OpenRoads',
      },
      {
        title: 'Ingeniero practicante',
        org: 'Municipalidad de Arequipa · Arequipa',
        dates: '2014-06 — 2016-07',
        bullets: ['Supervisó obras de servicios en 25 sitios.'],
        tech: 'AutoCAD · SIG',
      },
    ],
    education: [
      {
        degree: 'Ingeniería Civil',
        school: 'Pontificia Universidad Católica del Perú',
        dates: '2009 — 2014',
      },
    ],
    skills: [
      {
        group: 'Diseño',
        items: 'Vialidad · Drenaje · Movimiento de tierras',
      },
      {
        group: 'Software',
        items: 'Civil 3D · HEC-RAS · ArcGIS',
      },
      {
        group: 'Entrega',
        items: 'Permisos · Presupuestos · Supervisión',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/mecheverria',
        url: 'https://example.com',
      },
    ],
    certifications: ['Ingeniero colegiado, CIP', 'Seguridad en obra (2023)'],
    custom: [
      {
        heading: 'Proyectos',
        entries: [
          {
            title: 'Colector Río Surco',
            detail: 'US$18 M, 2023',
          },
        ],
      },
    ],
  },
  ribbon: {
    name: 'Fernanda Lugo',
    role: 'Productora de eventos',
    contact: 'f.lugo@ejemplo.com · (33) 5555-0141 · Cancún',
    summary:
      'Productora de eventos para congresos y lanzamientos de marca de hasta 4.000 invitados. Escaletas que se cumplen al minuto y presupuestos que se cumplen al peso.',
    experience: [
      {
        title: 'Productora de eventos sénior',
        org: 'Marquesina · Cancún',
        dates: '2020-06 — Actualidad',
        bullets: [
          'Produjo un congreso de 4.000 asistentes tres años seguidos, con 4,7/5 de valoración.',
          'Renegoció contratos con sedes; los costes bajaron un 12 % con el mismo espacio.',
        ],
      },
      {
        title: 'Gerente de eventos',
        org: 'Hoteles Caribe · Playa del Carmen',
        dates: '2017-03 — 2020-05',
        bullets: ['Organizó 100 bodas y eventos corporativos al año.'],
      },
      {
        title: 'Coordinadora de eventos',
        org: 'Expo Sureste · Mérida',
        dates: '2015-05 — 2017-02',
        bullets: ['Coordinó expositores en ferias comerciales.'],
      },
    ],
    education: [
      {
        degree: 'Licenciatura en Turismo',
        school: 'Universidad del Caribe',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Producción',
        items: 'Escaleta · Audiovisual · Escenografía',
      },
      {
        group: 'Planificación',
        items: 'Presupuestos · Proveedores · Contratos',
      },
      {
        group: 'Herramientas',
        items: 'Cvent · Asana · Excel',
      },
    ],
    links: [
      {
        label: 'fernandalugo.ejemplo.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Meeting Professional (CMP)'],
    custom: [
      {
        heading: 'Eventos',
        entries: [
          {
            title: 'Cumbre Lumen',
            detail: '4.000 asistentes, 2024',
          },
        ],
      },
    ],
  },
  keystone: {
    name: 'Lucía Paredes',
    role: 'Gerente de tienda',
    contact: 'l.paredes@ejemplo.com · (55) 5555-0172 · Ciudad de México',
    summary:
      'Gerente de tienda con ocho años al frente de tiendas de moda de alto volumen. Forma equipos que cumplen objetivos de venta y convierten visitas en clientes fieles.',
    experience: [
      {
        title: 'Gerente de tienda',
        org: 'Moda Norte · Ciudad de México',
        dates: '2020-04 — Actualidad',
        bullets: [
          'Subió las ventas anuales un 16 % con un equipo de 35 personas.',
          'Redujo la merma del 2 % al 0,8 % con un nuevo proceso de recepción.',
        ],
      },
      {
        title: 'Subgerente de tienda',
        org: 'Casa Clara · Puebla',
        dates: '2017-02 — 2020-03',
        bullets: ['Gestionó turnos y nóminas de 20 vendedores.'],
      },
      {
        title: 'Jefa de ventas',
        org: 'Casa Clara · Puebla',
        dates: '2015-06 — 2017-01',
        bullets: ['Mejor vendedora de la zona dos trimestres seguidos.'],
      },
    ],
    education: [
      {
        degree: 'Licenciatura en Administración',
        school: 'Universidad de las Américas Puebla',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Operaciones',
        items: 'Inventario · Turnos · Prevención de pérdidas',
      },
      {
        group: 'Liderazgo',
        items: 'Selección · Formación · Coaching',
      },
      {
        group: 'Herramientas',
        items: 'TPV · Excel · SAP',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/luciaparedes',
        url: 'https://example.com',
      },
    ],
    certifications: ['Diplomado en Gestión Comercial'],
    custom: [
      {
        heading: 'Premios',
        entries: [
          {
            title: 'Gerente del año de la zona centro',
            detail: '2023',
          },
        ],
      },
    ],
  },
  marker: {
    name: 'Elena Ruiz',
    role: 'Coordinadora de programas sociales',
    contact: 'elena.ruiz@ejemplo.com · 655 555 129 · Valencia',
    summary:
      'Coordinadora de programas de lectura para una fundación educativa. Forma voluntarios, redacta las memorias de las subvenciones y acompaña a 250 familias cada curso.',
    experience: [
      {
        title: 'Coordinadora de programas',
        org: 'Fundación Leer Juntos · Valencia',
        dates: '2021-09 — Actualidad',
        bullets: [
          'Amplió el programa de lectura de 100 a 250 niños.',
          'Redactó memorias que renovaron una subvención autonómica de 180.000 €.',
        ],
      },
      {
        title: 'Responsable de voluntariado',
        org: 'Asociación Páginas Abiertas · Castellón',
        dates: '2018-09 — 2021-07',
        bullets: ['Captó y formó a 120 voluntarios al año.'],
      },
      {
        title: 'Educadora social',
        org: 'Ayuntamiento de Sagunto · Sagunto',
        dates: '2017-01 — 2018-08',
        bullets: ['Acompañó a jóvenes en riesgo de abandono escolar.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Educación Social',
        school: 'Universitat de València',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      {
        group: 'Programas',
        items: 'Diseño · Difusión · Evaluación',
      },
      {
        group: 'Financiación',
        items: 'Subvenciones · Memorias · Donantes',
      },
      {
        group: 'Herramientas',
        items: 'Google Workspace · Canva · Excel',
      },
    ],
    links: [
      {
        label: 'elenaruiz.ejemplo.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certificado de Gestión del Voluntariado'],
    custom: [
      {
        heading: 'Voluntariado',
        entries: [
          {
            title: 'Vocal, huerto comunitario de Benimaclet',
            detail: '2020 — Actualidad',
          },
        ],
      },
    ],
  },
  plate: {
    name: 'Gabriela Montes',
    role: 'Asesora inmobiliaria',
    contact: 'g.montes@ejemplo.com · 611 555 163 · Madrid',
    summary:
      'Asesora inmobiliaria con 18 millones de euros vendidos al año en vivienda de lujo y primera vivienda. Fija precios que venden en semanas y negocia con firmeza.',
    experience: [
      {
        title: 'Asesora inmobiliaria sénior',
        org: 'Grupo Retiro Inmobiliaria · Madrid',
        dates: '2019-01 — Actualidad',
        bullets: [
          'Cerró 48 operaciones por 18 M€ en 2024.',
          'Vendió en 21 días de media frente a 45 del mercado.',
        ],
      },
      {
        title: 'Asesora de compradores',
        org: 'Hogar Clave · Alcobendas',
        dates: '2016-03 — 2018-12',
        bullets: ['Acompañó a 70 compradores en su primera vivienda.'],
      },
      {
        title: 'Comercial de alquileres',
        org: 'Residencial Las Tablas · Madrid',
        dates: '2014-06 — 2016-02',
        bullets: ['Mantuvo una ocupación del 96 % en 250 viviendas.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Marketing',
        school: 'Universidad Complutense de Madrid',
        dates: '2010 — 2014',
      },
    ],
    skills: [
      {
        group: 'Ventas',
        items: 'Negociación · Valoración · Home staging',
      },
      {
        group: 'Marketing',
        items: 'Anuncios · Jornadas de puertas abiertas · Redes',
      },
      {
        group: 'Herramientas',
        items: 'Idealista · Inmovilla · Canva',
      },
    ],
    links: [
      {
        label: 'gabrielamontes.ejemplo.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certificado API (Agente de la Propiedad Inmobiliaria)'],
    custom: [
      {
        heading: 'Premios',
        entries: [
          {
            title: 'Mejor asesora de la red, Madrid',
            detail: '2023',
          },
        ],
      },
    ],
  },
  aurora: {
    name: 'Diego Salas',
    role: 'Responsable de growth marketing',
    contact: 'diego.salas@ejemplo.com · 622 555 186 · Barcelona',
    summary:
      'Growth marketer para startups de software B2B, de semilla a serie B. Encuentra los canales que funcionan, los prueba rápido y los convierte en un motor repetible.',
    experience: [
      {
        title: 'Responsable de growth',
        org: 'Nubio · Barcelona',
        dates: '2021-05 — Actualidad',
        bullets: [
          'Pasó de 1.500 a 9.000 altas mensuales en 18 meses.',
          'Redujo el coste de adquisición un 35 % con email de ciclo de vida.',
        ],
      },
      {
        title: 'Performance marketer',
        org: 'Kanto Apps · Barcelona',
        dates: '2018-07 — 2021-04',
        bullets: ['Gestionó 2 M€ al año en buscadores y redes.'],
      },
      {
        title: 'Técnico de marketing',
        org: 'Brillo Digital · Girona',
        dates: '2016-09 — 2018-06',
        bullets: ['Lanzó el blog de la empresa hasta 30.000 lectores al mes.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Comunicación Audiovisual',
        school: 'Universitat Pompeu Fabra',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      {
        group: 'Growth',
        items: 'Experimentos · Embudos · Ciclo de vida',
      },
      {
        group: 'Canales',
        items: 'SEM · Paid social · SEO',
      },
      {
        group: 'Herramientas',
        items: 'Amplitude · HubSpot · Looker',
      },
    ],
    links: [
      {
        label: 'diegosalas.ejemplo.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certificación de Google Ads en Búsqueda'],
    custom: [
      {
        heading: 'Charlas',
        entries: [
          {
            title: 'South Summit, track de growth',
            detail: '2024',
          },
        ],
      },
    ],
  },
  forge: {
    name: 'Javier Ortega',
    role: 'Electricista industrial',
    contact: 'javier.ortega@ejemplo.com · 633 555 155 · Bilbao',
    summary:
      'Electricista industrial con once años en obra terciaria e industrial. Interpreta los planos, dirige la cuadrilla y supera la inspección a la primera.',
    experience: [
      {
        title: 'Encargado de electricidad',
        org: 'Electro Nervión · Bilbao',
        dates: '2019-03 — Actualidad',
        bullets: [
          'Dirigió cuadrillas de seis en la ampliación de un hospital de 9 M€.',
          'Cero accidentes con baja en 35.000 horas de trabajo.',
        ],
      },
      {
        title: 'Oficial electricista',
        org: 'Energía Cantábrica · Santander',
        dates: '2016-05 — 2019-02',
        bullets: ['Montó cuadros y automatismos en dos plantas.'],
      },
      {
        title: 'Ayudante electricista',
        org: 'Instalaciones Deusto · Bilbao',
        dates: '2012-06 — 2016-04',
        bullets: ['Formado junto a un instalador autorizado.'],
      },
    ],
    education: [
      {
        degree: 'Técnico Superior en Sistemas Electrotécnicos',
        school: 'CIFP Repélega',
        dates: '2010 — 2012',
      },
    ],
    skills: [
      {
        group: 'Electricidad',
        items: 'Canalizaciones · Cuadros · Automatismos',
      },
      {
        group: 'Seguridad',
        items: 'PRL · Consignación · Trabajos en altura',
      },
      {
        group: 'Herramientas',
        items: 'Fluke · AutoCAD · Dobladoras',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/javierortega',
        url: 'https://example.com',
      },
    ],
    certifications: ['Carné de Instalador Electricista Autorizado'],
    custom: [
      {
        heading: 'Formación',
        entries: [
          {
            title: 'Curso de PRL de 60 horas',
            detail: '2022',
          },
        ],
      },
    ],
  },
  bistro: {
    name: 'Camila Ferrer',
    role: 'Gerente de restaurante',
    contact: 'c.ferrer@ejemplo.com · 644 555 137 · San Sebastián',
    summary:
      'Gerente de restaurantes con servicio de mesa y cien cubiertos por noche. Una sala cálida, una cuenta de resultados ajustada y un equipo que se queda.',
    experience: [
      {
        title: 'Gerente',
        org: 'Casa Urgull · San Sebastián',
        dates: '2020-02 — Actualidad',
        bullets: [
          'Subió la facturación un 20 % con el coste de personal en el 30 %.',
          'Obtuvo un Bib Gourmand Michelin el primer año.',
        ],
      },
      {
        title: 'Subgerente',
        org: 'Taberna del Puerto · Bilbao',
        dates: '2017-04 — 2020-01',
        bullets: ['Formó a 25 camareros en vinos y servicio.'],
      },
      {
        title: 'Jefa de sala',
        org: 'Asador Mendi · Vitoria',
        dates: '2015-03 — 2017-03',
        bullets: ['Dirigió servicios de 200 cubiertos los fines de semana.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Dirección Hotelera',
        school: 'Basque Culinary Center',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Gestión',
        items: 'Cuenta de resultados · Personal · Inventario',
      },
      {
        group: 'Servicio',
        items: 'Vinos · Eventos · Atención al cliente',
      },
      {
        group: 'Herramientas',
        items: 'CoverManager · Revo · Excel',
      },
    ],
    links: [
      {
        label: 'camilaferrer.ejemplo.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Sumiller certificada, Court of Master Sommeliers'],
    custom: [
      {
        heading: 'Premios',
        entries: [
          {
            title: 'Bib Gourmand, Casa Urgull',
            detail: '2021',
          },
        ],
      },
    ],
  },
  matrix: {
    name: 'Andrés Molina',
    role: 'Administrador de sistemas',
    contact: 'andres.molina@ejemplo.com · (81) 5555-0118 · Monterrey',
    summary:
      'Administrador de sistemas para una empresa de 1.500 puestos en nube híbrida. Automatiza lo rutinario, parchea a tiempo y mantiene la disponibilidad por encima del 99,95 %.',
    experience: [
      {
        title: 'Administrador de sistemas sénior',
        org: 'Transportes Regios · Monterrey',
        dates: '2020-09 — Actualidad',
        bullets: [
          'Migró 150 servidores a Azure sin caídas imprevistas.',
          'Automatizó los parches: el ciclo mensual pasó de 5 días a 1.',
        ],
      },
      {
        title: 'Administrador de sistemas',
        org: 'Salud Norte · San Pedro Garza García',
        dates: '2017-06 — 2020-08',
        bullets: ['Gestionó el Directorio Activo de 3.000 cuentas.'],
      },
      {
        title: 'Técnico de soporte',
        org: 'Caja Popular Nuevo León · Monterrey',
        dates: '2015-07 — 2017-05',
        bullets: ['Resolvió el 88 % de las incidencias al primer contacto.'],
      },
    ],
    education: [
      {
        degree: 'Ingeniería en Sistemas Computacionales',
        school: 'Tecnológico de Monterrey',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Plataformas',
        items: 'Azure · VMware · Windows Server',
      },
      {
        group: 'Automatización',
        items: 'PowerShell · Ansible · Terraform',
      },
      {
        group: 'Seguridad',
        items: 'Intune · Defender · Okta',
      },
    ],
    links: [
      {
        label: 'github.com/andresmolina',
        url: 'https://example.com',
      },
    ],
    certifications: ['Microsoft Certified: Azure Administrator'],
    custom: [
      {
        heading: 'Proyectos',
        entries: [
          {
            title: 'Restablecimiento de contraseñas autoservicio',
            detail: '500 incidencias menos al mes',
          },
        ],
      },
    ],
  },
  campus: {
    name: 'Sara Iglesias',
    role: 'Graduada en Ingeniería Informática',
    contact: 'sara.iglesias@ejemplo.com · 655 555 194 · Salamanca',
    summary:
      'Graduada en Ingeniería Informática con dos prácticas en desarrollo y una librería de código abierto publicada. Busca su primer puesto en backend.',
    experience: [
      {
        title: 'Prácticas de ingeniería de software',
        org: 'Tormes Labs · Salamanca',
        dates: '2025-06 — 2025-09',
        bullets: [
          'Construyó una API interna con 1,5 M de peticiones al día.',
          'Redujo un proceso nocturno de 3 horas a 45 minutos.',
        ],
      },
      {
        title: 'Becaria de colaboración, Estructuras de Datos',
        org: 'Universidad de Salamanca · Salamanca',
        dates: '2024-10 — 2025-05',
        bullets: ['Impartió prácticas semanales a 50 alumnos.'],
      },
      {
        title: 'Prácticas de desarrollo web',
        org: 'Medios Castilla · Valladolid',
        dates: '2024-06 — 2024-09',
        bullets: ['Lanzó el rediseño de un diario digital.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Ingeniería Informática',
        school: 'Universidad de Salamanca',
        dates: '2022 — 2026',
      },
    ],
    skills: [
      {
        group: 'Lenguajes',
        items: 'Python · Java · TypeScript',
      },
      {
        group: 'Asignaturas',
        items: 'Algoritmos · Bases de datos · Sistemas operativos',
      },
      {
        group: 'Herramientas',
        items: 'Git · Docker · PostgreSQL',
      },
    ],
    links: [
      {
        label: 'github.com/saraiglesias',
        url: 'https://example.com',
      },
    ],
    certifications: ['AWS Certified Cloud Practitioner'],
    custom: [
      {
        heading: 'Proyectos',
        entries: [
          {
            title: 'colita, cola de tareas de código abierto',
            detail: '900 estrellas en GitHub',
          },
        ],
      },
    ],
  },
  civic: {
    name: 'Manuel Herrero',
    role: 'Técnico de la Administración',
    contact: 'm.herrero@ejemplo.com · 666 555 147 · Zaragoza',
    summary:
      'Técnico de programas públicos y exmilitar con doce años en logística y gestión pública. Sigue cada partida al euro y redacta los informes que deciden los presupuestos.',
    experience: [
      {
        title: 'Técnico de gestión de programas',
        org: 'Gobierno de Aragón · Zaragoza',
        dates: '2020-10 — Actualidad',
        bullets: [
          'Supervisó un programa de ayudas de 120 M€ en 33 comarcas.',
          'Redactó los informes trimestrales para la consejería.',
        ],
      },
      {
        title: 'Oficial de logística',
        org: 'Ejército de Tierra · Zaragoza',
        dates: '2014-06 — 2020-09',
        bullets: ['Dirigió el abastecimiento de un batallón de 700 efectivos.'],
      },
      {
        title: 'Suboficial de abastecimiento',
        org: 'Ejército de Tierra · Valencia',
        dates: '2012-01 — 2014-05',
        bullets: ['Gestionó 5 M€ de material sin pérdidas.'],
      },
    ],
    education: [
      {
        degree: 'Máster en Gestión Pública',
        school: 'Universidad de Zaragoza',
        dates: '2018 — 2020',
      },
    ],
    skills: [
      {
        group: 'Análisis',
        items: 'Presupuestos · Indicadores · Informes',
      },
      {
        group: 'Programas',
        items: 'Subvenciones · Cumplimiento · Contratación',
      },
      {
        group: 'Herramientas',
        items: 'Excel · Power BI · SAP',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/manuelherrero',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certificación PMP en Dirección de Proyectos'],
    custom: [
      {
        heading: 'Habilitación',
        entries: [
          {
            title: 'Habilitación de seguridad nacional',
            detail: 'Vigente',
          },
        ],
      },
    ],
  },
  duo: {
    name: 'Beatriz Lozano',
    role: 'Consultora de estrategia',
    contact: 'b.lozano@ejemplo.com · 677 555 123 · Madrid',
    summary:
      'Consultora de estrategia al frente de programas de operaciones y costes para clientes industriales y de consumo. Convierte un diagnóstico en un plan que el cliente puede ejecutar.',
    experience: [
      {
        title: 'Gerente de proyecto',
        org: 'Castellana Consulting · Madrid',
        dates: '2021-01 — Actualidad',
        bullets: [
          'Dirigió un programa de costes de 30 M€ para un cliente de consumo.',
          'Coordinó equipos de seis personas en tres países.',
        ],
      },
      {
        title: 'Consultora sénior',
        org: 'Castellana Consulting · Madrid',
        dates: '2018-08 — 2020-12',
        bullets: [
          'Rediseñó la cadena de suministro de un fabricante de equipos médicos.',
        ],
      },
      {
        title: 'Analista de negocio',
        org: 'Atlántico Partners · Barcelona',
        dates: '2016-07 — 2018-07',
        bullets: ['Construyó los modelos de 10 propuestas a clientes.'],
      },
    ],
    education: [
      {
        degree: 'MBA',
        school: 'IESE Business School',
        dates: '2014 — 2016',
      },
    ],
    skills: [
      {
        group: 'Estrategia',
        items: 'Operaciones · Costes · Due diligence',
      },
      {
        group: 'Ejecución',
        items: 'Talleres · Gestión del cambio · Hojas de ruta',
      },
      {
        group: 'Herramientas',
        items: 'Excel · PowerPoint · Alteryx',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/beatrizlozano',
        url: 'https://example.com',
      },
    ],
    certifications: ['Lean Six Sigma Black Belt'],
    custom: [
      {
        heading: 'Logros clave',
        entries: [
          {
            title: '80 M€ de ahorros entregados',
            detail: '2019 — 2024',
          },
        ],
      },
    ],
  },
  halo: {
    name: 'Inmaculada Rubio',
    role: 'Responsable de experiencia de cliente',
    contact: 'i.rubio@ejemplo.com · 655 555 141 · Valencia',
    summary:
      'Responsable de experiencia de cliente al frente de equipos de atención y tienda. Mantiene un servicio cercano y rápido mientras crece el volumen.',
    experience: [
      {
        title: 'Responsable de experiencia de cliente',
        org: 'Mediterránea Outdoor · Valencia',
        dates: '2021-04 — Actualidad',
        bullets: [
          'Subió la satisfacción del cliente del 82 % al 94 % en dos años.',
          'Dirige un equipo de 28 personas entre chat, teléfono y tiendas.',
        ],
      },
      {
        title: 'Encargada de tienda',
        org: 'Mediterránea Outdoor · Alicante',
        dates: '2018-02 — 2021-03',
        bullets: ['Aumentó las ventas anuales de la tienda un 18 %.'],
      },
      {
        title: 'Coordinadora de atención al cliente',
        org: 'Levante Telecom · Castellón',
        dates: '2015-06 — 2018-01',
        bullets: ['Redujo la espera media de 9 a 3 minutos.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Comunicación',
        school: 'Universitat de València',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Servicio',
        items: 'Reclamaciones · Formación · Recuperación del cliente',
      },
      {
        group: 'Operaciones',
        items: 'Turnos · Revisiones de calidad · Incorporaciones',
      },
      {
        group: 'Herramientas',
        items: 'Zendesk · Salesforce · Shopify',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/inmaculadarubio',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certificación en experiencia de cliente (CCXP)'],
    custom: [
      {
        heading: 'Reconocimientos',
        entries: [
          {
            title: 'Mejor responsable regional del año',
            detail: '2022',
          },
        ],
      },
    ],
  },
  fern: {
    name: 'Íñigo Arrieta',
    role: 'Responsable de sostenibilidad',
    contact: 'i.arrieta@ejemplo.com · 688 555 172 · Pamplona',
    summary:
      'Responsable de sostenibilidad que convierte objetivos climáticos en proyectos que granjas y plantas pueden ejecutar. Mide lo que cambia y lo cuenta con claridad.',
    experience: [
      {
        title: 'Responsable de sostenibilidad',
        org: 'Cooperativa Láctea del Norte · Pamplona',
        dates: '2020-09 — Actualidad',
        bullets: [
          'Redujo un 31 % las emisiones de alcance 1 y 2 en 40 granjas socias.',
          'Consiguió 2 M€ en ayudas públicas para captura de metano.',
        ],
      },
      {
        title: 'Analista ambiental',
        org: 'Ebro Consultores · Zaragoza',
        dates: '2017-05 — 2020-08',
        bullets: [
          'Hizo análisis de ciclo de vida para 15 productores de alimentos.',
        ],
      },
      {
        title: 'Técnico de campo',
        org: 'Laboratorio Agrario de Navarra · Tudela',
        dates: '2015-06 — 2017-04',
        bullets: ['Muestreó la salud del suelo en 120 parcelas.'],
      },
    ],
    education: [
      {
        degree: 'Máster en Ciencias Ambientales',
        school: 'Universidad de Navarra',
        dates: '2013 — 2015',
      },
    ],
    skills: [
      {
        group: 'Clima',
        items: 'Huella de carbono · Ciclo de vida · Objetivos',
      },
      {
        group: 'Agricultura',
        items: 'Salud del suelo · Pastoreo · Calidad del agua',
      },
      {
        group: 'Herramientas',
        items: 'ArcGIS · Excel · SimaPro',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/inigoarrieta',
        url: 'https://example.com',
      },
    ],
    certifications: ['Huella de carbono según GHG Protocol'],
    custom: [
      {
        heading: 'Voluntariado',
        entries: [
          {
            title: 'Miembro del consejo de la cuenca del Arga',
            detail: '2019 — Actualidad',
          },
        ],
      },
    ],
  },
  passport: {
    name: 'Claire Moreno',
    role: 'Intérprete de conferencias (ES · EN · FR)',
    contact: 'c.moreno@ejemplo.com · 611 555 190 · Barcelona',
    summary:
      'Intérprete de conferencias y traductora entre español, inglés y francés. Prepara cada encargo para que la sala oiga al orador, no a la intérprete.',
    experience: [
      {
        title: 'Intérprete de plantilla',
        org: 'Consejo Euromediterráneo de Comercio · Barcelona',
        dates: '2019-03 — Actualidad',
        bullets: [
          'Interpreta 60 cumbres y consejos al año.',
          'Creó el glosario que usan ocho intérpretes.',
        ],
      },
      {
        title: 'Traductora autónoma',
        org: 'Por cuenta propia · Lyon',
        dates: '2016-01 — 2019-02',
        bullets: ['Tradujo 400.000 palabras de textos jurídicos y médicos.'],
      },
      {
        title: 'Coordinadora de viajes',
        org: 'Viajes Pirineo · Girona',
        dates: '2014-05 — 2015-12',
        bullets: ['Organizó visitas para 1.200 viajeros de 14 países.'],
      },
    ],
    education: [
      {
        degree: 'Máster en Interpretación de Conferencias',
        school: 'Universidad de Granada',
        dates: '2012 — 2014',
      },
    ],
    skills: [
      {
        group: 'Interpretación',
        items: 'Simultánea · Consecutiva · Susurrada',
      },
      {
        group: 'Traducción',
        items: 'Jurídica · Médica · Comercial',
      },
      {
        group: 'Herramientas',
        items: 'Trados · Interprefy · Zoom',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/clairemoreno',
        url: 'https://example.com',
      },
    ],
    certifications: ['Traductora-intérprete jurada de francés'],
    custom: [
      {
        heading: 'Asociaciones',
        entries: [
          {
            title: 'Miembro de ASETRAD',
            detail: '2017 — Actualidad',
          },
        ],
      },
    ],
  },
  balance: {
    name: 'Sergio Valcárcel',
    role: 'Director de programas',
    contact: 's.valcarcel@ejemplo.com · 677 555 186 · Sevilla',
    summary:
      'Director de programas que coordina entregas entre varios equipos de operaciones y tecnología. Mantiene alcance, presupuesto y personas apuntando a la misma fecha.',
    experience: [
      {
        title: 'Director de programas',
        org: 'Hospitales del Guadalquivir · Sevilla',
        dates: '2020-07 — Actualidad',
        bullets: [
          'Entregó una migración de historias clínicas de 12 M€ en 9 hospitales.',
          'Gestiona una cartera de 12 proyectos y 60 personas.',
        ],
      },
      {
        title: 'Jefe de proyecto',
        org: 'Transportes Bética · Córdoba',
        dates: '2017-03 — 2020-06',
        bullets: [
          'Implantó un sistema de rutas que redujo el gasto en combustible un 9 %.',
        ],
      },
      {
        title: 'Analista de negocio',
        org: 'Banco del Sur · Jerez',
        dates: '2014-08 — 2017-02',
        bullets: ['Redactó los requisitos de 5 sistemas de sucursal.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Ingeniería de Organización Industrial',
        school: 'Universidad de Sevilla',
        dates: '2010 — 2014',
      },
    ],
    skills: [
      {
        group: 'Entrega',
        items: 'Hojas de ruta · Presupuestos · Riesgos e incidencias',
      },
      {
        group: 'Métodos',
        items: 'Agile · Cascada · Gestión del cambio',
      },
      {
        group: 'Herramientas',
        items: 'Jira · MS Project · Smartsheet',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/sergiovalcarcel',
        url: 'https://example.com',
      },
    ],
    certifications: ['Project Management Professional (PMP)'],
    custom: [
      {
        heading: 'Voluntariado',
        entries: [
          {
            title: 'Mentor en el capítulo de PMI Sur de España',
            detail: '2021 — Actualidad',
          },
        ],
      },
    ],
  },
  reel: {
    name: 'Álvaro Benítez',
    role: 'Supervisor de postproducción',
    contact: 'a.benitez@ejemplo.com · 699 555 118 · Madrid',
    summary:
      'Supervisor de postproducción de series y largometrajes. Cumple los plazos planificando montaje, sonido y acabado como una sola cadena.',
    experience: [
      {
        title: 'Supervisor de postproducción',
        org: 'Gran Vía Producciones · Madrid',
        dates: '2020-02 — Actualidad',
        bullets: [
          'Entregó 3 temporadas de 10 capítulos a tiempo.',
          'Bajó un 15 % el coste de acabado al hacer el etalonaje en casa.',
        ],
      },
      {
        title: 'Coordinador de postproducción',
        org: 'Faro Media · Barcelona',
        dates: '2017-08 — 2020-01',
        bullets: ['Siguió 2.000 planos de efectos con cuatro proveedores.'],
      },
      {
        title: 'Ayudante de montaje',
        org: 'Cine Atlántico · Bilbao',
        dates: '2015-03 — 2017-07',
        bullets: ['Preparó los copiones de dos largometrajes.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Comunicación Audiovisual',
        school: 'Universidad Complutense de Madrid',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Postproducción',
        items: 'Calendarios · Presupuestos · Entregas',
      },
      {
        group: 'Montaje',
        items: 'Avid Media Composer · Conformado · Copiones',
      },
      {
        group: 'Acabado',
        items: 'DaVinci Resolve · Pro Tools · Control de calidad',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/alvarobenitez',
        url: 'https://example.com',
      },
    ],
    certifications: ['Avid Certified User: Media Composer'],
    custom: [
      {
        heading: 'Créditos',
        entries: [
          {
            title: 'Faro del Norte (serie)',
            detail: '2022 — 2024',
          },
        ],
      },
    ],
  },
  block: {
    name: 'Nerea Solís',
    role: 'Diseñadora de producto sénior',
    contact: 'nerea.solis@ejemplo.com · 622 555 163 · Málaga',
    summary:
      'Diseñadora de producto que lanza sistemas de diseño y las funciones construidas sobre ellos. Prototipa en código para resolver dudas antes de que lleguen a ingeniería.',
    experience: [
      {
        title: 'Diseñadora de producto sénior',
        org: 'Bucle Labs · Málaga',
        dates: '2021-06 — Actualidad',
        bullets: [
          'Dirigió el sistema de diseño que usan 6 equipos.',
          'Subió un 11 % la conversión de prueba a pago con un nuevo onboarding.',
        ],
      },
      {
        title: 'Diseñadora de producto',
        org: 'Cestaclara · En remoto',
        dates: '2018-09 — 2021-05',
        bullets: ['Diseñó el pago que usan 2 millones de compradores al mes.'],
      },
      {
        title: 'Diseñadora UX',
        org: 'Estudio Píxel · Sevilla',
        dates: '2016-07 — 2018-08',
        bullets: [
          'Lanzó 9 aplicaciones de clientes, de la investigación a la publicación.',
        ],
      },
    ],
    education: [
      {
        degree: 'Grado en Diseño Digital',
        school: 'ESNE Madrid',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      {
        group: 'Diseño',
        items: 'Sistemas de diseño · Prototipado · Interacción',
      },
      {
        group: 'Investigación',
        items: 'Pruebas de usabilidad · Entrevistas · Mapas de recorrido',
      },
      {
        group: 'Código',
        items: 'React · CSS · Plugins de Figma',
      },
    ],
    links: [
      {
        label: 'nereasolis.design',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certificado UX de Nielsen Norman'],
    custom: [
      {
        heading: 'Charlas',
        entries: [
          {
            title: 'Sistemas de diseño a escala, Interaction Sevilla',
            detail: '2023',
          },
        ],
      },
    ],
  },
  lab: {
    name: 'Dra. Marta Llorente',
    role: 'Científica investigadora sénior',
    contact: 'm.llorente@ejemplo.com · 633 555 155 · Barcelona',
    summary:
      'Científica en biología celular y desarrollo de ensayos. Lleva los ensayos del laboratorio al cribado, con los controles que hacen fiables los datos.',
    experience: [
      {
        title: 'Científica investigadora sénior',
        org: 'Hélice Therapeutics · Barcelona',
        dates: '2020-01 — Actualidad',
        bullets: [
          'Desarrolló 4 ensayos celulares que hoy se usan en cribado.',
          'Redujo la variabilidad de los ensayos del 18 % al 6 %.',
        ],
      },
      {
        title: 'Investigadora posdoctoral',
        org: 'Instituto de Biomedicina del Mediterráneo · Valencia',
        dates: '2016-09 — 2019-12',
        bullets: [
          'Publicó 5 artículos sobre señalización de estrés en linfocitos T.',
        ],
      },
      {
        title: 'Técnica de investigación',
        org: 'Novabio Ibérica · Madrid',
        dates: '2013-06 — 2016-08',
        bullets: ['Hizo ELISA y citometría de flujo para 3 programas.'],
      },
    ],
    education: [
      {
        degree: 'Doctorado en Biología Molecular',
        school: 'Universitat de Barcelona',
        dates: '2010 — 2016',
      },
    ],
    skills: [
      {
        group: 'Ensayos',
        items: 'Ensayos celulares · ELISA · Citometría de flujo',
      },
      {
        group: 'Molecular',
        items: 'CRISPR · qPCR · Western blot',
      },
      {
        group: 'Datos',
        items: 'GraphPad Prism · R · Benchling',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/martallorente',
        url: 'https://example.com',
      },
    ],
    certifications: ['Buenas Prácticas de Laboratorio (BPL)'],
    custom: [
      {
        heading: 'Publicaciones',
        entries: [
          {
            title:
              'Señalización de estrés en linfocitos T efectores, Cell Reports',
            detail: '2019',
          },
        ],
      },
    ],
  },
  frame: {
    name: 'Ramón Escudero',
    role: 'Responsable de cumplimiento normativo',
    contact: 'r.escudero@ejemplo.com · 644 555 137 · Bilbao',
    summary:
      'Responsable de cumplimiento en seguros y servicios financieros. Diseña controles que superan la auditoría y con los que el negocio puede trabajar.',
    experience: [
      {
        title: 'Responsable de cumplimiento normativo',
        org: 'Seguros Cantábrico · Bilbao',
        dates: '2019-04 — Actualidad',
        bullets: [
          'Cerró 23 observaciones del supervisor antes de la siguiente inspección.',
          'Implantó un programa de riesgo de conducta para 900 empleados.',
        ],
      },
      {
        title: 'Auditor interno sénior',
        org: 'Banca Norte · Santander',
        dates: '2016-02 — 2019-03',
        bullets: ['Dirigió 30 auditorías de controles de crédito y tesorería.'],
      },
      {
        title: 'Auditor',
        org: 'Arriola y Peña Auditores · Madrid',
        dates: '2013-09 — 2016-01',
        bullets: ['Probó controles internos de 6 clientes cotizados.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Administración y Dirección de Empresas',
        school: 'Universidad de Deusto',
        dates: '2009 — 2013',
      },
    ],
    skills: [
      {
        group: 'Cumplimiento',
        items: 'Inspecciones · Políticas · Riesgo de conducta',
      },
      {
        group: 'Auditoría',
        items: 'Control interno · Pruebas de controles · Evaluación de riesgos',
      },
      {
        group: 'Herramientas',
        items: 'AuditBoard · Excel · Tableau',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/ramonescudero',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Internal Auditor (CIA)'],
    custom: [
      {
        heading: 'Cargos de consejo',
        entries: [
          {
            title: 'Tesorero del Banco de Alimentos de Bizkaia',
            detail: '2020 — Actualidad',
          },
        ],
      },
    ],
  },
  haven: {
    name: 'Lucía Carmona',
    role: 'Trabajadora social sanitaria',
    contact: 'l.carmona@ejemplo.com · 655 555 128 · Granada',
    summary:
      'Trabajadora social que acompaña a familias en crisis, duelo y recuperación. Coordina la atención para que nadie tenga que contar su historia dos veces.',
    experience: [
      {
        title: 'Trabajadora social sanitaria',
        org: 'Centro de Salud Albaicín · Granada',
        dates: '2019-08 — Actualidad',
        bullets: [
          'Atiende a 45 personas adultas y familias.',
          'Creó un grupo de duelo que se reúne cada semana desde hace cuatro años.',
        ],
      },
      {
        title: 'Gestora de casos',
        org: 'Servicios Juveniles del Sur · Córdoba',
        dates: '2016-06 — 2019-07',
        bullets: ['Encontró vivienda estable para 120 jóvenes.'],
      },
      {
        title: 'Orientadora de línea de crisis',
        org: 'Teléfono de la Esperanza · Málaga',
        dates: '2014-09 — 2016-05',
        bullets: ['Atendió más de 3.000 llamadas de crisis.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Trabajo Social',
        school: 'Universidad de Granada',
        dates: '2010 — 2014',
      },
    ],
    skills: [
      {
        group: 'Clínica',
        items: 'Atención informada en trauma · TCC · Intervención en crisis',
      },
      {
        group: 'Práctica',
        items: 'Gestión de casos · Terapia familiar · Grupos',
      },
      {
        group: 'Idiomas',
        items: 'Español · Inglés',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/luciacarmona',
        url: 'https://example.com',
      },
    ],
    certifications: ['Colegiada en el Colegio de Trabajo Social de Granada'],
    custom: [
      {
        heading: 'Voluntariado',
        entries: [
          {
            title: 'Patrona de la Casa de Acogida Paz',
            detail: '2018 — Actualidad',
          },
        ],
      },
    ],
  },
  fold: {
    name: 'Montserrat Puig',
    role: 'Asistente de dirección general',
    contact: 'm.puig@ejemplo.com · 666 555 104 · Barcelona',
    summary:
      'Asistente de dirección que gestiona la agenda, los viajes y los consejos del consejero delegado. Mantiene la oficina en calma y que nada se quede sin hacer.',
    experience: [
      {
        title: 'Asistente de dirección general',
        org: 'Logística Llobregat · Barcelona',
        dates: '2020-03 — Actualidad',
        bullets: [
          'Prepara 4 consejos y 12 visitas de inversores al año.',
          'Redujo un 22 % el gasto en viajes con una nueva política de reservas.',
        ],
      },
      {
        title: 'Responsable de oficina',
        org: 'Prado Analytics · Barcelona',
        dates: '2016-05 — 2020-02',
        bullets: ['Organizó dos traslados de oficina para 140 personas.'],
      },
      {
        title: 'Administrativa',
        org: 'Bufete Ribera · Tarragona',
        dates: '2013-08 — 2016-04',
        bullets: ['Gestionó las agendas de cinco socios.'],
      },
    ],
    education: [
      {
        degree: 'Grado en Administración y Dirección de Empresas',
        school: 'Universitat Pompeu Fabra',
        dates: '2009 — 2013',
      },
    ],
    skills: [
      {
        group: 'Asistencia',
        items: 'Agendas · Viajes · Documentación de consejo',
      },
      {
        group: 'Oficina',
        items: 'Proveedores · Presupuestos · Incorporaciones',
      },
      {
        group: 'Herramientas',
        items: 'Outlook · Concur · Notion',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/montserratpuig',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certificado de Secretariado de Dirección'],
    custom: [
      {
        heading: 'Reconocimientos',
        entries: [
          {
            title: 'Empleada del año',
            detail: '2022',
          },
        ],
      },
    ],
  },
};
