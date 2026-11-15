/*
 * The Spanish samples for the marketing gallery's Spanish page (`render.mts
 * --site`): the same seven people as `samples.mts`, written in Spanish, with
 * more than a page of material each so every template fills its page by
 * trimming. Every person, employer and figure is invented; contact details use
 * reserved example domains and 555 numbers.
 */
import type { ResumeObject } from '@resumegraph/core';
import { SAMPLE_FOR } from './samples.mjs';

type Sample = Omit<
  ResumeObject,
  'section_headings' | 'custom_sections' | 'courses' | 'passions'
> & {
  volunteering: { title: string; detail: string }[];
  courses: { title: string; description: string }[];
};

const resume = ({ volunteering, ...s }: Sample): ResumeObject =>
  ({
    ...s,
    section_headings: {},
    custom_sections: [
      {
        id: 'volunteering',
        heading: 'Voluntariado',
        author: 'candidate',
        entries: volunteering.map((v) => ({ ...v, bullets: [] })),
      },
    ],
    passions: [],
  }) as unknown as ResumeObject;

const software = resume({
  name: 'Daniel Okafor',
  headline: 'Ingeniero de software sénior',
  contact: {
    email: 'daniel.okafor@example.com',
    phone: '(415) 555-0142',
    location: 'Oakland, CA',
  },
  links: [
    { label: 'github.com/dokafor', url: 'https://github.com/dokafor' },
    { label: 'dokafor.dev', url: 'https://dokafor.dev' },
  ],
  summary:
    'Ingeniero backend con nueve años construyendo plataformas de pagos y logística en TypeScript y Go. Diseña servicios de los que dependen otros equipos, los mantiene rápidos bajo carga y forma a otros ingenieros con revisiones de código y guardias.',
  experience: [
    {
      company: 'Northwind Payments',
      title: 'Ingeniero de software sénior',
      location: 'San Francisco, CA',
      start: '2021-03',
      end: 'Actual',
      bullets: [
        'Diseñé la API de pagos que usan cuatro equipos de producto, con unas 300.000 solicitudes al día.',
        'Reescribí el servicio de liquidación en Go y bajé la latencia p95 de 820 ms a 310 ms.',
        'Dirigí el paso de la conciliación nocturna por lotes a una basada en eventos con Kafka.',
        'Mentoricé a cinco ingenieros; dos ascendieron en menos de dieciocho meses.',
      ],
      tech: ['Go', 'TypeScript', 'PostgreSQL', 'Kafka', 'AWS'],
    },
    {
      company: 'Brightline Freight',
      title: 'Ingeniero de software',
      location: 'Oakland, CA',
      start: '2018-01',
      end: '2021-02',
      bullets: [
        'Construí el flujo de seguimiento de envíos que procesa 2 millones de eventos al día.',
        'Introduje pruebas de contrato entre ocho servicios y reduje a la mitad los fallos de integración.',
        'Administré un clúster PostgreSQL de 2 TB con migraciones sin tiempo de inactividad.',
      ],
      tech: ['Node.js', 'PostgreSQL', 'Redis'],
    },
    {
      company: 'Lumen Studio',
      title: 'Desarrollador backend',
      location: 'Berkeley, CA',
      start: '2015-06',
      end: '2017-12',
      bullets: [
        'Entregué servicios REST para clientes minoristas con un 99,9 % de disponibilidad.',
        'Automaticé los despliegues con Terraform: de dos horas a diez minutos.',
        'Construí el módulo de informes que usan 40 cuentas de clientes.',
      ],
      tech: ['Node.js', 'MySQL', 'Terraform'],
    },
    {
      company: 'Civic Data Lab',
      title: 'Becario de ingeniería de software',
      location: 'Berkeley, CA',
      start: '2014-06',
      end: '2015-05',
      bullets: [
        'Construí un panel de transporte público que consultan 12.000 vecinos al mes.',
        'Limpié y publiqué tres conjuntos de datos abiertos de la ciudad.',
      ],
      tech: ['Python'],
    },
  ],
  education: [
    {
      school: 'Universidad de California, Berkeley',
      degree: 'Grado',
      field: 'Informática',
      location: 'Berkeley, CA',
      start: '2011',
      end: '2015',
    },
  ],
  skills: [
    { category: 'Lenguajes', items: ['Go', 'TypeScript', 'Python', 'SQL'] },
    {
      category: 'Plataformas',
      items: ['AWS', 'Kubernetes', 'Terraform', 'Docker'],
    },
    { category: 'Datos', items: ['PostgreSQL', 'Kafka', 'Redis'] },
    {
      category: 'Prácticas',
      items: ['Diseño de APIs', 'Revisión de código', 'Guardias', 'Mentoría'],
    },
  ],
  certifications: [
    'AWS Certified Solutions Architect – Associate (2022)',
    'Certified Kubernetes Application Developer (2021)',
  ],
  achievements: [
    {
      title: 'Premio a la excelencia en ingeniería',
      description:
        'Northwind Payments, 2023, por la reescritura de la liquidación.',
    },
    {
      title: 'Ponente',
      description: 'GopherCon 2022, «Conciliar dinero con eventos».',
    },
  ],
  languages: [
    { name: 'Inglés', level: 'native' },
    { name: 'Yoruba', level: 'fluent' },
  ],
  volunteering: [
    {
      title: 'Code for Oakland',
      detail:
        'Mentor desde 2019. Sesiones semanales de ayuda para nuevos desarrolladores.',
    },
    {
      title: 'Banco de Alimentos de la Bahía',
      detail: 'Creé el planificador de turnos que usan 800 voluntarios.',
    },
  ],
  courses: [
    {
      title: 'Sistemas distribuidos',
      description: 'MIT OpenCourseWare 6.824, 2020.',
    },
    { title: 'Liderar equipos de ingeniería', description: 'Reforge, 2023.' },
  ],
});

const designer = resume({
  name: 'Lucía Fernández',
  headline: 'Diseñadora de producto',
  contact: {
    email: 'lucia.fernandez@example.com',
    phone: '(312) 555-0187',
    location: 'Chicago, IL',
  },
  links: [{ label: 'luciafernandez.design', url: 'https://example.com' }],
  summary:
    'Diseñadora de producto con ocho años creando productos web y móviles para salud y comercio. Convierte la investigación en flujos sencillos, construye sistemas de diseño que los equipos sí usan y trabaja con ingeniería desde el boceto hasta el lanzamiento.',
  experience: [
    {
      company: 'Harbor Health',
      title: 'Diseñadora de producto sénior',
      location: 'Chicago, IL',
      start: '2021-04',
      end: 'Actual',
      bullets: [
        'Rediseñé la reserva de citas; las reservas completadas subieron del 61 % al 84 %.',
        'Construí el sistema de diseño que hoy usan tres aplicaciones y 40 pantallas.',
        'Hago 30 entrevistas a pacientes al año y comparto los hallazgos con producto.',
        'Trabajé con ingeniería en accesibilidad hasta cumplir WCAG 2.2 AA.',
      ],
      tech: ['Figma', 'Maze', 'Storybook'],
    },
    {
      company: 'Canvas & Co.',
      title: 'Diseñadora de producto',
      location: 'Chicago, IL',
      start: '2018-02',
      end: '2021-03',
      bullets: [
        'Dirigí el rediseño del pago para un cliente minorista: conversión +18 %.',
        'Creé la aplicación móvil desde el primer boceto hasta su publicación.',
        'Introduje críticas de diseño semanales en un equipo de nueve personas.',
      ],
      tech: ['Figma', 'Principle'],
    },
    {
      company: 'Fieldnote Agency',
      title: 'Diseñadora de interfaces',
      location: 'Milwaukee, WI',
      start: '2016-01',
      end: '2018-01',
      bullets: [
        'Diseñé sitios y paneles para 20 clientes.',
        'Creé un conjunto reutilizable de 180 iconos.',
        'Prototipé interacciones para pruebas de usabilidad con clientes.',
      ],
      tech: ['Sketch', 'After Effects'],
    },
    {
      company: 'Studio Norte',
      title: 'Diseñadora gráfica',
      location: 'Milwaukee, WI',
      start: '2014-06',
      end: '2015-12',
      bullets: [
        'Creé identidades de marca para restaurantes y tiendas locales.',
        'Preparé archivos de impresión para carteles, menús y envases.',
      ],
      tech: [],
    },
  ],
  education: [
    {
      school: 'School of the Art Institute of Chicago',
      degree: 'Grado',
      field: 'Diseño de comunicación visual',
      start: '2010',
      end: '2014',
    },
  ],
  skills: [
    {
      category: 'Diseño',
      items: ['Diseño de interacción', 'Sistemas de diseño', 'Prototipado'],
    },
    {
      category: 'Investigación',
      items: ['Entrevistas', 'Pruebas de usabilidad', 'Mapas de recorrido'],
    },
    { category: 'Herramientas', items: ['Figma', 'Maze', 'Adobe CC'] },
    { category: 'Oficio', items: ['Tipografía', 'Ilustración', 'Animación'] },
  ],
  certifications: [
    'Nielsen Norman Group UX Certification (2020)',
    'Accessibility Specialist, IAAP CPACC (2022)',
  ],
  achievements: [
    {
      title: 'Core77 Design Award, mención',
      description: 'Categoría de interacción, 2022, por la reserva de citas.',
    },
  ],
  languages: [
    { name: 'Español', level: 'native' },
    { name: 'Inglés', level: 'fluent' },
    { name: 'Portugués', level: 'intermediate' },
  ],
  volunteering: [
    {
      title: 'Design for Good Chicago',
      detail: 'Diseño gratuito para organizaciones de barrio, desde 2019.',
    },
    {
      title: 'AIGA Chicago',
      detail: 'Revisora de portafolios de estudiantes, dos veces al año.',
    },
  ],
  courses: [
    { title: 'Diseño inclusivo', description: 'IDEO U, 2021.' },
    {
      title: 'Prototipado avanzado en Figma',
      description: 'Taller de Figma Config, 2023.',
    },
  ],
});

const finance = resume({
  name: 'Margaret Chen',
  headline: 'Analista financiera sénior',
  contact: {
    email: 'margaret.chen@example.com',
    phone: '(212) 555-0119',
    location: 'Nueva York, NY',
  },
  links: [{ label: 'linkedin.com/in/mchen', url: 'https://example.com' }],
  summary:
    'Analista financiera con siete años en planificación financiera corporativa y banca de inversión. Construye los modelos con los que decide la dirección, explica las desviaciones en lenguaje claro y acorta los ciclos de cierre y previsión con mejores herramientas.',
  experience: [
    {
      company: 'Meridian Consumer Brands',
      title: 'Analista financiera sénior',
      location: 'Nueva York, NY',
      start: '2021-07',
      end: 'Actual',
      bullets: [
        'Soy responsable del plan operativo anual de 420 M$ y de la previsión mensual.',
        'Reduje el cierre mensual de ocho a cinco días automatizando conciliaciones.',
        'Construí el modelo de precios detrás de una mejora del 4 % del margen en dos categorías.',
        'Presento los resultados mensuales a la directora financiera y a la dirección regional.',
      ],
      tech: ['Excel', 'Power BI', 'NetSuite'],
    },
    {
      company: 'Hollis & Grant',
      title: 'Analista de banca de inversión',
      location: 'Nueva York, NY',
      start: '2018-07',
      end: '2021-06',
      bullets: [
        'Modelé siete operaciones cerradas por un total de 1.900 M$.',
        'Preparé materiales para consejos y contactos con compradores en mandatos de venta.',
        'Gestioné las salas de datos de tres adquisiciones.',
      ],
      tech: ['Excel', 'FactSet', 'Capital IQ'],
    },
    {
      company: 'Atlas Retail Group',
      title: 'Analista financiera',
      location: 'Jersey City, NJ',
      start: '2017-06',
      end: '2018-06',
      bullets: [
        'Seguí la rentabilidad de 120 tiendas.',
        'Construí un panel semanal de ventas para los gerentes de zona.',
      ],
      tech: ['Excel', 'SQL'],
    },
    {
      company: 'Brookfield Advisory',
      title: 'Analista en prácticas',
      location: 'Nueva York, NY',
      start: '2016-06',
      end: '2016-08',
      bullets: [
        'Elaboré análisis de empresas comparables para dos clientes industriales.',
        'Limpié y concilié cinco años de datos de ventas de un cliente.',
      ],
      tech: [],
    },
  ],
  education: [
    {
      school: 'New York University, Stern School of Business',
      degree: 'Grado',
      field: 'Finanzas y contabilidad',
      start: '2013',
      end: '2017',
    },
  ],
  skills: [
    {
      category: 'Finanzas',
      items: ['FP&A', 'Valoración', 'Previsión', 'Análisis de desviaciones'],
    },
    {
      category: 'Herramientas',
      items: ['Excel', 'Power BI', 'NetSuite', 'SQL'],
    },
    {
      category: 'Comunicación',
      items: ['Informes al consejo', 'Presentaciones a la dirección'],
    },
  ],
  certifications: [
    'Candidata al CFA nivel II',
    'Financial Modeling & Valuation Analyst, CFI (2019)',
  ],
  achievements: [
    {
      title: 'President’s Club',
      description: 'Meridian Consumer Brands, 2023.',
    },
  ],
  languages: [
    { name: 'Inglés', level: 'native' },
    { name: 'Mandarín', level: 'fluent' },
  ],
  volunteering: [
    {
      title: 'Junior Achievement de Nueva York',
      detail: 'Voluntaria de educación financiera en institutos.',
    },
    {
      title: 'Mentoría de antiguos alumnos de NYU Stern',
      detail: 'Mentora de dos estudiantes de finanzas al año.',
    },
  ],
  courses: [
    {
      title: 'Modelado avanzado en Excel',
      description: 'Wall Street Prep, 2020.',
    },
    {
      title: 'SQL para análisis de datos',
      description: 'Mode Analytics, 2022.',
    },
  ],
});

const nurse = resume({
  name: 'Priya Raghunathan',
  headline: 'Enfermera de cuidados intensivos',
  contact: {
    email: 'p.raghunathan@example.com',
    phone: '(312) 555-0148',
    location: 'Chicago, IL',
  },
  links: [
    { label: 'linkedin.com/in/praghunathan', url: 'https://example.com' },
  ],
  summary:
    'Enfermera de cuidados intensivos con nueve años en UCI de trauma y posquirúrgicas. Supervisora del turno de noche, forma a recién graduadas y lidera el trabajo de la unidad en seguridad del relevo y respuesta a la sepsis.',
  experience: [
    {
      company: 'Riverbend Medical Center',
      title: 'Supervisora de enfermería, UCI',
      location: 'Chicago, IL',
      start: '2021-03',
      end: 'Actual',
      bullets: [
        'Dirijo una unidad de 14 camas en el turno de noche; reduje un 22 % el tiempo de relevo al reescribir la lista SBAR.',
        'Lideré la implantación del protocolo de sepsis en tres unidades: el tiempo hasta el antibiótico bajó de 74 a 41 minutos.',
        'Coordino el flujo de camas con urgencias y quirófano.',
        'Formo parte del comité de prevención de caídas de la unidad.',
      ],
      tech: [],
    },
    {
      company: 'St. Alder Hospital',
      title: 'Enfermera, UCI quirúrgica',
      location: 'Evanston, IL',
      start: '2017-06',
      end: '2021-02',
      bullets: [
        'Tutoricé a 11 recién graduadas en su primera rotación; las 11 seguían al año.',
        'Atendí a pacientes poscardíacos y de trasplante con ventilación y TCRR.',
        'En el comité de caídas, las caídas por 1.000 días-paciente bajaron de 3,1 a 1,4.',
      ],
      tech: [],
    },
    {
      company: 'Lakeshore Community Hospital',
      title: 'Enfermera médico-quirúrgica',
      location: 'Chicago, IL',
      start: '2015-08',
      end: '2017-05',
      bullets: [
        'Atendía a seis pacientes en una planta de 32 camas; suplencia de supervisión los fines de semana.',
        'Impartí educación al alta a pacientes y familias.',
      ],
      tech: [],
    },
  ],
  education: [
    {
      school: 'University of Illinois Chicago',
      degree: 'Grado',
      field: 'Enfermería',
      start: '2011',
      end: '2015',
    },
  ],
  skills: [
    {
      category: 'Clínica',
      items: ['ACLS', 'BLS', 'Ventilación mecánica', 'TCRR', 'Triaje'],
    },
    { category: 'Sistemas', items: ['Epic', 'Cerner', 'CPOE'] },
    {
      category: 'Liderazgo',
      items: ['Tutoría', 'Suplencia de supervisión', 'Auditorías de calidad'],
    },
  ],
  certifications: [
    'CCRN — Cuidados críticos del adulto (2019)',
    'TNCC — Curso básico de enfermería en trauma (2018)',
    'Licencia de enfermera registrada de Illinois',
  ],
  achievements: [
    {
      title: 'Premio DAISY a la enfermería extraordinaria',
      description: 'Riverbend Medical Center, 2022.',
    },
  ],
  languages: [
    { name: 'Inglés', level: 'native' },
    { name: 'Tamil', level: 'fluent' },
  ],
  volunteering: [
    {
      title: 'Clínica gratuita de Chicago',
      detail: 'Enfermera voluntaria un sábado al mes desde 2018.',
    },
    {
      title: 'Cruz Roja Americana',
      detail: 'Voluntaria en donaciones de sangre y albergues de emergencia.',
    },
  ],
  courses: [
    { title: 'Farmacología en cuidados críticos', description: 'AACN, 2021.' },
    {
      title: 'Liderazgo para supervisoras',
      description: 'Riverbend Medical Center, 2022.',
    },
  ],
});

const operations = resume({
  name: 'Robert Hayes',
  headline: 'Director de operaciones',
  contact: {
    email: 'robert.hayes@example.com',
    phone: '(617) 555-0163',
    location: 'Boston, MA',
  },
  links: [{ label: 'linkedin.com/in/roberthayes', url: 'https://example.com' }],
  summary:
    'Líder de operaciones con quince años dirigiendo redes de distribución y fabricación. Forma equipos que cumplen los niveles de servicio a menor coste y aporta métodos lean, métricas claras y comunicación constante a empresas en crecimiento.',
  experience: [
    {
      company: 'Cobalt Home Goods',
      title: 'Director de operaciones',
      location: 'Boston, MA',
      start: '2019-02',
      end: 'Actual',
      bullets: [
        'Dirijo tres centros de distribución y 420 personas en el noreste.',
        'Subí la entrega a tiempo del 88 % al 97 % y bajé un 12 % el coste por pedido.',
        'Abrí una nave de 28.000 m² en plazo y 1,2 M$ por debajo del presupuesto.',
        'Introduje una revisión operativa semanal que adoptaron todos los centros.',
      ],
      tech: [],
    },
    {
      company: 'Granite Manufacturing',
      title: 'Gerente de operaciones de planta',
      location: 'Worcester, MA',
      start: '2013-05',
      end: '2019-01',
      bullets: [
        'Dirigí una planta de 180 personas que produce 95 M$ al año en componentes.',
        'Reduje la chatarra un 31 % con un programa lean y 5S en cuatro líneas.',
        'Logré la recertificación ISO 9001 sin no conformidades mayores.',
      ],
      tech: [],
    },
    {
      company: 'Harbor Logistics',
      title: 'Supervisor de operaciones',
      location: 'Providence, RI',
      start: '2009-06',
      end: '2013-04',
      bullets: [
        'Supervisé a 60 operarios en el turno de tarde de un almacén 24 horas.',
        'Reduje los errores de preparación un 40 % con un nuevo plan de ubicaciones.',
      ],
      tech: [],
    },
  ],
  education: [
    {
      school: 'Northeastern University',
      degree: 'MBA',
      field: 'Dirección de operaciones',
      start: '2014',
      end: '2016',
    },
    {
      school: 'University of Rhode Island',
      degree: 'Grado',
      field: 'Ingeniería industrial',
      start: '2005',
      end: '2009',
    },
  ],
  skills: [
    {
      category: 'Operaciones',
      items: ['Lean', 'Six Sigma', 'S&OP', 'Planificación de capacidad'],
    },
    {
      category: 'Liderazgo',
      items: ['Equipos multisede', 'Presupuestos', 'Contratación'],
    },
    { category: 'Sistemas', items: ['SAP', 'Manhattan WMS', 'Tableau'] },
  ],
  certifications: ['Lean Six Sigma Black Belt (2015)', 'APICS CSCP (2017)'],
  achievements: [
    {
      title: 'Responsable de operaciones del año',
      description: 'Cobalt Home Goods, 2021.',
    },
  ],
  languages: [{ name: 'Inglés', level: 'native' }],
  volunteering: [
    {
      title: 'Banco de Alimentos de Boston',
      detail:
        'Asesoré la distribución del almacén; la capacidad subió un 25 %.',
    },
    {
      title: 'SCORE Boston',
      detail: 'Mentor de operaciones para pequeños empresarios.',
    },
  ],
  courses: [
    {
      title: 'Analítica de la cadena de suministro',
      description: 'MITx MicroMasters, 2018.',
    },
    { title: 'Dirigir personas y equipos', description: 'Coursera, 2020.' },
  ],
});

const teacher = resume({
  name: 'Amara Nwosu',
  headline: 'Profesora de ciencias de secundaria',
  contact: {
    email: 'amara.nwosu@example.com',
    phone: '(512) 555-0174',
    location: 'Austin, TX',
  },
  links: [],
  summary:
    'Profesora de ciencias con diez años enseñando química y biología a alumnos de 14 a 18 años. Diseña clases centradas en el laboratorio, acompaña a profesores nuevos y ha subido la tasa de aprobados en cada asignatura con objetivos claros y retroalimentación constante.',
  experience: [
    {
      company: 'Westlake High School',
      title: 'Profesora de química y jefa de departamento',
      location: 'Austin, TX',
      start: '2019-08',
      end: 'Actual',
      bullets: [
        'Imparto cinco grupos de química y química AP, unos 140 alumnos al año.',
        'Subí la tasa de aprobados en AP del 58 % al 81 % en cuatro años.',
        'Dirijo un departamento de ocho docentes; renové el plan común de laboratorio.',
        'Acompaño a dos profesores de primer año cada curso.',
      ],
      tech: [],
    },
    {
      company: 'Eastside Early College',
      title: 'Profesora de biología',
      location: 'Austin, TX',
      start: '2015-08',
      end: '2019-06',
      bullets: [
        'Enseñé biología y ciencias ambientales a alumnos de 14 y 15 años.',
        'Puse en marcha la feria de ciencias: de 12 a 70 proyectos.',
        'Diseñé una unidad de trabajo de campo con el departamento de parques de la ciudad.',
      ],
      tech: [],
    },
    {
      company: 'Distrito Escolar Independiente de Austin',
      title: 'Profesora en prácticas',
      location: 'Austin, TX',
      start: '2014-08',
      end: '2015-05',
      bullets: [
        'Impartí ciencias integradas en codocencia durante dos semestres.',
        'Planifiqué y dirigí una unidad de seis semanas sobre reacciones químicas.',
      ],
      tech: [],
    },
    {
      company: 'Aggie Learning Center',
      title: 'Tutora de química',
      location: 'College Station, TX',
      start: '2012-01',
      end: '2014-05',
      bullets: [
        'Di tutorías de química general a 30 universitarios por semestre.',
        'Escribí series de problemas para las sesiones de repaso semanales.',
      ],
      tech: [],
    },
  ],
  education: [
    {
      school: 'The University of Texas at Austin',
      degree: 'Máster',
      field: 'Didáctica de las ciencias',
      start: '2016',
      end: '2018',
    },
    {
      school: 'Texas A&M University',
      degree: 'Grado',
      field: 'Química',
      start: '2010',
      end: '2014',
    },
  ],
  skills: [
    {
      category: 'Docencia',
      items: [
        'Prácticas de laboratorio',
        'Diseño curricular',
        'Atención a la diversidad',
      ],
    },
    {
      category: 'Evaluación',
      items: ['Preparación AP', 'Evaluación por estándares'],
    },
    {
      category: 'Herramientas',
      items: ['Google Classroom', 'Canvas', 'Vernier'],
    },
  ],
  certifications: [
    'Certificado docente de Texas, Ciencias 7–12',
    'AP Chemistry Summer Institute (2020)',
  ],
  achievements: [
    {
      title: 'Profesora del año',
      description: 'Westlake High School, 2022.',
    },
  ],
  languages: [
    { name: 'Inglés', level: 'native' },
    { name: 'Igbo', level: 'advanced' },
  ],
  volunteering: [
    {
      title: 'Olimpiada de Ciencias de Austin',
      detail: 'Coordinadora de pruebas desde 2017.',
    },
    {
      title: 'Sábados de chicas en STEM',
      detail: 'Dirige talleres mensuales de química.',
    },
  ],
  courses: [
    { title: 'Enseñar química AP', description: 'College Board, 2020.' },
    {
      title: 'Prácticas restaurativas en la escuela',
      description: 'Región 13, 2021.',
    },
  ],
});

const marketing = resume({
  name: 'Hannah Brooks',
  headline: 'Gerente de marketing',
  contact: {
    email: 'hannah.brooks@example.com',
    phone: '(206) 555-0161',
    location: 'Seattle, WA',
  },
  links: [{ label: 'hannahbrooks.io', url: 'https://example.com' }],
  summary:
    'Gerente de marketing B2B con ocho años haciendo crecer la cartera de oportunidades con contenido, correo de ciclo de vida y búsqueda de pago. Planifica campañas del brief al informe y trabaja codo a codo con ventas en lo que significan los números.',
  experience: [
    {
      company: 'Fieldstone Software',
      title: 'Gerente de marketing',
      location: 'Seattle, WA',
      start: '2021-02',
      end: 'Actual',
      bullets: [
        'Hice crecer un 64 % la cartera generada por marketing en dos años.',
        'Rehíce los correos de nutrición; las solicitudes de demo subieron un 38 %.',
        'Gestiono un presupuesto anual de 1,4 M$ entre pago, eventos y contenido.',
        'Dirijo un equipo de cuatro personas y dos agencias.',
      ],
      tech: ['HubSpot', 'Salesforce', 'GA4'],
    },
    {
      company: 'Arcwell Media',
      title: 'Responsable de contenido',
      location: 'Seattle, WA',
      start: '2018-05',
      end: '2021-01',
      bullets: [
        'Lancé un boletín que llegó a 40.000 lectores.',
        'Publicamos 120 artículos al año; el tráfico orgánico se triplicó.',
        'Puse en marcha una serie de seminarios web con 600 asistentes de media.',
      ],
      tech: ['WordPress', 'Ahrefs'],
    },
    {
      company: 'Lumen Goods',
      title: 'Coordinadora de marketing',
      location: 'Portland, OR',
      start: '2016-06',
      end: '2018-04',
      bullets: [
        'Gestioné la búsqueda de pago con un presupuesto de 30.000 $ al mes.',
        'Coordiné tres ferias comerciales al año.',
      ],
      tech: ['Google Ads'],
    },
  ],
  education: [
    {
      school: 'University of Washington',
      degree: 'Grado',
      field: 'Comunicación',
      start: '2012',
      end: '2016',
    },
  ],
  skills: [
    {
      category: 'Canales',
      items: ['Búsqueda de pago', 'Correo', 'Contenido', 'Eventos'],
    },
    {
      category: 'Herramientas',
      items: ['HubSpot', 'Salesforce', 'GA4', 'Figma'],
    },
    { category: 'Análisis', items: ['Atribución', 'Pruebas A/B', 'SQL'] },
  ],
  certifications: [
    'Google Ads Search Certification (2023)',
    'HubSpot Inbound Marketing (2022)',
  ],
  achievements: [
    {
      title: 'Ponente, B2B Marketing Summit',
      description: '2024, «Correos de nutrición que ventas sí lee».',
    },
  ],
  languages: [
    { name: 'Inglés', level: 'native' },
    { name: 'Francés', level: 'intermediate' },
  ],
  volunteering: [
    {
      title: 'Fundación de la Biblioteca Pública de Seattle',
      detail: 'Llevé gratis la campaña anual de donaciones por correo.',
    },
    {
      title: 'Women in Marketing Seattle',
      detail: 'Organiza encuentros trimestrales.',
    },
  ],
  courses: [
    { title: 'Analítica de marketing', description: 'Wharton Online, 2022.' },
    { title: 'Estrategia de marca', description: 'Section, 2023.' },
  ],
});

/** Each English sample's Spanish counterpart, matched by the person. */
const BY_NAME: Record<string, ResumeObject> = Object.fromEntries(
  [software, designer, finance, nurse, operations, teacher, marketing].map(
    (r) => [r.name, r],
  ),
);

/** Which Spanish sample each template shows: the same person as in English. */
export const SAMPLE_FOR_ES: Record<string, ResumeObject> = Object.fromEntries(
  Object.entries(SAMPLE_FOR).map(([id, en]) => {
    const es = BY_NAME[en.name];
    if (!es) throw new Error(`no Spanish sample for ${en.name}`);
    return [id, es];
  }),
);
