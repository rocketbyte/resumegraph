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
};
