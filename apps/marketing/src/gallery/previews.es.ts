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
};
