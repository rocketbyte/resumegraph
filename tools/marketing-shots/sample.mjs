/*
 * The sample candidates. Daniela Ortiz, Sofia Lindqvist, the employers and
 * every figure here are invented: this is what the screenshots on the site
 * show, and each image is marked as sample data.
 *
 * The tailored resume is Sofia's, the same person, role and template as the
 * hero (`HERO_RESUME` in apps/marketing/src/content.ts), so the page shows one
 * resume rather than two. The tracker, calendar, letter and assessments are
 * Daniela's job search.
 */
const NORTHWIND = 'Northwind Pay';
const HARBOR = 'Harbor & Pine CPAs';
const OAKLINE = 'Oakline Advisors';
const CALDERA = 'Caldera Health';
const BRIGHTWATER = 'Brightwater Foods';
const LUMEN = 'Lumen Freight';
const NORTHGATE = 'Northgate Logistics';
const SUNDIAL = 'Sundial Hotels';
const TALLGRASS = 'Tallgrass Energy Co-op';
const WILLOW = 'Willow Creek School District';
const MERIDIAN = 'Meridian Peak Software';

const app = (key, title, company, stage, location, interest, tags = []) => ({
  key,
  title,
  company,
  stage,
  location,
  interest,
  tags,
  work_mode: 'hybrid',
  employment_type: 'full_time',
});

/** Sofia's resume, tailored to the hero's role, in the hero's template. */
const resume = (t) => ({
  result: {
    resume_object: {
      name: t.name,
      headline: t.headline,
      contact: {
        email: 'sofia.lindqvist@example.com',
        phone: t.phone,
        location: t.location,
      },
      links: [
        { label: 'linkedin.com/in/sofialindqvist', url: 'https://example.com' },
      ],
      summary: t.summary,
      skills: t.skills,
      experience: t.experience,
      education: t.education,
      certifications: ['Certified Scrum Product Owner (2019)'],
    },
    changes: t.changes,
    answer_placements: [],
    still_missing: t.missing,
  },
  presentation: {
    template_id: 'contemporary',
    edits: [],
    ...(t.language && { language: t.language }),
    updated_at: new Date().toISOString(),
  },
});

const KEYWORDS = ['payments', 'Stripe', 'Adyen', 'checkout', 'PCI DSS'];

export const sample = {
  en: {
    applications: [
      app('accepted', 'Senior Accountant', HARBOR, 'accepted', 'Boston, MA', 5),
      app('offer', 'Accounting Manager', OAKLINE, 'offer', 'Boston, MA', 4),
      app(
        'int1',
        'Senior Staff Accountant',
        CALDERA,
        'interviewing',
        'Cambridge, MA',
        5,
      ),
      app(
        'int2',
        'Financial Reporting Accountant',
        BRIGHTWATER,
        'interviewing',
        'Remote',
        4,
      ),
      app(
        'scr1',
        'General Ledger Accountant',
        LUMEN,
        'screening',
        'Quincy, MA',
        3,
      ),
      app(
        'scr2',
        'Senior Tax Accountant',
        NORTHGATE,
        'screening',
        'Providence, RI',
        3,
      ),
      app('app1', 'Revenue Accountant', MERIDIAN, 'applied', 'Remote', 4),
      app('app2', 'Staff Accountant', SUNDIAL, 'applied', 'Boston, MA', 3),
      app(
        'app3',
        'Accounts Payable Lead',
        TALLGRASS,
        'applied',
        'Worcester, MA',
        2,
      ),
      app('sav1', 'Senior Auditor', WILLOW, 'saved', 'Newton, MA', 3),
      app(
        'sav2',
        'Corporate Accountant',
        'Fernhill Biotech',
        'saved',
        'Waltham, MA',
        4,
      ),
    ],
    rounds: (at) => [
      {
        app: 'int1',
        kind: 'behavioral',
        title: 'Controller interview',
        starts_at: at(2, 14),
        duration_minutes: 45,
        format: 'video',
        meeting_url: 'https://meet.example.com/caldera',
      },
      {
        app: 'int2',
        kind: 'case_study',
        title: 'Month-end close case study',
        starts_at: at(5, 11),
        duration_minutes: 60,
        format: 'video',
        meeting_url: 'https://meet.example.com/brightwater',
      },
      {
        app: 'int1',
        kind: 'final',
        title: 'Meet the CFO',
        starts_at: at(9, 15),
        duration_minutes: 45,
        format: 'in_person',
        location: 'Cambridge, MA',
      },
      {
        app: 'scr1',
        kind: 'recruiter_call',
        title: 'Recruiter call',
        starts_at: at(3, 10),
        duration_minutes: 30,
        format: 'phone',
      },
      {
        app: 'scr2',
        kind: 'phone_screen',
        title: 'Hiring manager call',
        starts_at: at(4, 13),
        duration_minutes: 30,
        format: 'phone',
      },
      {
        app: 'int2',
        kind: 'panel',
        title: 'Finance team panel',
        starts_at: at(6, 15),
        duration_minutes: 60,
        format: 'video',
        meeting_url: 'https://meet.example.com/brightwater-2',
      },
    ],
    reminders: (date) => [
      {
        app: 'offer',
        title: 'Reply to the Oakline offer',
        due: { date: date(1) },
      },
      {
        app: 'app1',
        title: 'Follow up with Meridian Peak',
        due: { date: date(0) },
      },
      {
        app: 'scr2',
        title: 'Send references to Northgate',
        due: { date: date(3) },
      },
    ],
    run: (run_id) => ({
      run_id,
      status: 'done',
      match_score: 58,
      match_score_after: 92,
      requirements_evidenced: 10,
      requirements_total: 11,
      updated_at: new Date().toISOString(),
      job: {
        title: 'Group Product Manager, Payments',
        company: NORTHWIND,
        seniority: 'senior',
        keywords: KEYWORDS,
      },
      ...resume({
        name: 'Sofia Lindqvist',
        headline: 'Senior Product Manager, Payments',
        phone: '(415) 555-0137',
        location: 'San Francisco, CA',
        summary:
          'Product leader with nine years in payments and fintech. Took two products from launch to $40M in annual revenue and built the teams that run them.',
        skills: [
          { category: 'Product', items: ['Roadmaps', 'Pricing', 'Discovery'] },
          { category: 'Payments', items: ['Cards', 'ACH', 'SEPA', 'PCI DSS'] },
          { category: 'Data', items: ['SQL', 'Amplitude', 'Looker'] },
        ],
        experience: [
          {
            company: 'Lumen Bank',
            title: 'Senior Product Manager, Payments',
            start: '2021-03',
            end: 'Present',
            bullets: [
              'Led the checkout redesign across 14 markets: conversion up 18%, fraud losses down 22%.',
              'Launched instant payouts on Stripe and Adyen, now $40M in annual revenue.',
              'Lead a team of 4 product managers and 2 designers; set the payments roadmap with the CFO.',
            ],
            tech: [],
          },
          {
            company: 'Fieldstone Commerce',
            title: 'Product Manager',
            start: '2018-01',
            end: '2021-02',
            bullets: [
              'Shipped subscription billing to 3,000 merchants in its first year.',
              'Ran 60+ A/B tests a year and made experiments part of every launch.',
            ],
            tech: [],
          },
          {
            company: 'Orbit Analytics',
            title: 'Associate Product Manager',
            start: '2015-07',
            end: '2017-12',
            bullets: [
              'Took the dashboard builder from beta to 12,000 weekly users.',
            ],
            tech: [],
          },
        ],
        education: [
          { school: 'INSEAD', degree: 'MBA', start: '2013', end: '2015' },
          {
            school: 'Stockholm School of Economics',
            degree: 'BSc, Economics',
            start: '2009',
            end: '2012',
          },
        ],
        changes: [
          'Moved your payments results to the top, since this role leads a payments product.',
          'Named Stripe and Adyen exactly as the posting does.',
          'Added the team you told us you lead in the coaching questions.',
        ],
        missing: ['Experience with card issuing'],
      }),
    }),
    letters: [
      {
        id: 'sample-letter',
        run_id: 'sample-run',
        created_at: new Date().toISOString(),
        target_role: 'Senior Accountant',
        company: HARBOR,
      },
    ],
    letter: (id, run_id) => ({
      id,
      run_id,
      created_at: new Date().toISOString(),
      target_role: 'Senior Accountant',
      letter: {
        recipient: `Hiring Team, ${HARBOR}`,
        greeting: 'Dear Hiring Team,',
        paragraphs: [
          `The Senior Accountant role at ${HARBOR} asks for someone who can lead a clean, fast close. That has been my work for the past five years.`,
          'At Bayview Medical Group I cut the month-end close from nine days to five across four entities by standardizing reconciliations in NetSuite. I also prepare the GAAP statements our audit committee reviews each quarter, and we have had no material adjustments in three years.',
          'Before that, I led fieldwork on twelve audits a year at Corbin & Wade, so I know what your clients need from the numbers. I would love to talk about how I can help your team.',
        ],
        closing: 'Sincerely,',
        signature: 'Daniela Ortiz',
        still_missing: [],
      },
    }),
    assessments: {
      has_profile: true,
      topics: [
        topic('US GAAP', 'us-gaap', 'technical', 92),
        topic('Excel for Finance', 'excel-for-finance', 'technical', 88),
        topic(
          'Account Reconciliation',
          'account-reconciliation',
          'technical',
          95,
        ),
        topic('NetSuite', 'netsuite', 'technical'),
        topic('SOX Controls', 'sox-controls', 'technical'),
        topic('Attention to Detail', 'attention-to-detail', 'interpersonal'),
      ],
    },
  },
};

function topic(name, slug, kind, percent) {
  const score = percent && {
    score: Math.round((percent * 21) / 100),
    total: 21,
    percent,
    taken_at: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    duration_s: 960,
  };
  return {
    topic: name,
    slug,
    kind,
    in_profile: true,
    result: percent
      ? {
          topic: name,
          attempts: 1,
          best: score,
          latest: { ...score, attempt_id: `a-${slug}` },
          public: true,
          updated_at: new Date().toISOString(),
        }
      : null,
  };
}

const en = sample.en;
const titles = {
  'Senior Accountant': 'Contadora Sénior',
  'Accounting Manager': 'Gerente de Contabilidad',
  'Senior Staff Accountant': 'Contadora de Planta Sénior',
  'Financial Reporting Accountant': 'Contadora de Reportes Financieros',
  'General Ledger Accountant': 'Contadora de Libro Mayor',
  'Senior Tax Accountant': 'Contadora de Impuestos Sénior',
  'Revenue Accountant': 'Contadora de Ingresos',
  'Staff Accountant': 'Contadora de Planta',
  'Accounts Payable Lead': 'Líder de Cuentas por Pagar',
  'Senior Auditor': 'Auditora Sénior',
  'Corporate Accountant': 'Contadora Corporativa',
};
const rounds = {
  'Controller interview': 'Entrevista con el controller',
  'Month-end close case study': 'Caso práctico de cierre mensual',
  'Meet the CFO': 'Reunión con la CFO',
  'Recruiter call': 'Llamada con reclutamiento',
  'Hiring manager call': 'Llamada con la gerencia',
  'Finance team panel': 'Panel con el equipo de finanzas',
};
const reminders = {
  'Reply to the Oakline offer': 'Responder la oferta de Oakline',
  'Follow up with Meridian Peak': 'Dar seguimiento a Meridian Peak',
  'Send references to Northgate': 'Enviar referencias a Northgate',
};

sample.es = {
  applications: en.applications.map((a) => ({
    ...a,
    title: titles[a.title],
    location: a.location === 'Remote' ? 'Remoto' : a.location,
  })),
  rounds: (at) => en.rounds(at).map((r) => ({ ...r, title: rounds[r.title] })),
  reminders: (date) =>
    en.reminders(date).map((r) => ({ ...r, title: reminders[r.title] })),
  run: (run_id) => {
    const run = en.run(run_id);
    return {
      ...run,
      job: { ...run.job, title: 'Group Product Manager, Pagos' },
      ...resume({
        name: 'Sofía Lindqvist',
        headline: 'Gerente de producto sénior, Pagos',
        phone: '+34 612 555 137',
        location: 'Madrid',
        language: 'es',
        summary:
          'Líder de producto con nueve años en pagos y fintech. Llevé dos productos desde su lanzamiento hasta 40 M$ de ingresos anuales y formé los equipos que los dirigen.',
        skills: [
          {
            category: 'Producto',
            items: ['Hoja de ruta', 'Precios', 'Discovery'],
          },
          { category: 'Pagos', items: ['Tarjetas', 'ACH', 'SEPA', 'PCI DSS'] },
          { category: 'Datos', items: ['SQL', 'Amplitude', 'Looker'] },
        ],
        experience: [
          {
            company: 'Lumen Bank',
            title: 'Gerente de producto sénior, Pagos',
            start: '2021-03',
            end: 'Actual',
            bullets: [
              'Dirigí el rediseño del checkout en 14 mercados: conversión +18 %, pérdidas por fraude −22 %.',
              'Lancé los pagos instantáneos con Stripe y Adyen, hoy 40 M$ de ingresos anuales.',
              'Dirijo un equipo de 4 gerentes de producto y 2 diseñadores; defino la hoja de ruta con el CFO.',
            ],
            tech: [],
          },
          {
            company: 'Fieldstone Commerce',
            title: 'Gerente de producto',
            start: '2018-01',
            end: '2021-02',
            bullets: [
              'Lancé la facturación por suscripción a 3.000 comercios en su primer año.',
              'Más de 60 pruebas A/B al año; los experimentos, parte de cada lanzamiento.',
            ],
            tech: [],
          },
          {
            company: 'Orbit Analytics',
            title: 'Gerente de producto asociada',
            start: '2015-07',
            end: '2017-12',
            bullets: [
              'Llevé el creador de paneles de la beta a 12.000 usuarios semanales.',
            ],
            tech: [],
          },
        ],
        education: [
          { school: 'INSEAD', degree: 'MBA', start: '2013', end: '2015' },
          {
            school: 'Stockholm School of Economics',
            degree: 'Grado en Economía',
            start: '2009',
            end: '2012',
          },
        ],
        changes: [
          'Pusimos primero tus resultados en pagos, porque este puesto dirige un producto de pagos.',
          'Nombramos Stripe y Adyen tal como aparecen en la oferta.',
          'Agregamos el equipo que nos contaste que diriges en las preguntas del coach.',
        ],
        missing: ['Experiencia con emisión de tarjetas'],
      }),
    };
  },
  letters: en.letters.map((l) => ({ ...l, target_role: 'Contadora Sénior' })),
  letter: (id, run_id) => ({
    ...en.letter(id, run_id),
    target_role: 'Contadora Sénior',
    letter: {
      recipient: `Equipo de selección, ${HARBOR}`,
      greeting: 'Estimado equipo:',
      paragraphs: [
        `El puesto de Contadora Sénior en ${HARBOR} pide a alguien capaz de liderar un cierre limpio y rápido. A eso me he dedicado los últimos cinco años.`,
        'En Bayview Medical Group reduje el cierre mensual de nueve a cinco días en cuatro entidades al estandarizar las conciliaciones en NetSuite. También preparo los estados financieros que revisa el comité de auditoría cada trimestre, sin ajustes materiales en tres años.',
        'Antes dirigí el trabajo de campo de doce auditorías al año en Corbin & Wade, así que sé lo que sus clientes necesitan de las cifras. Me encantaría conversar sobre cómo puedo ayudar a su equipo.',
      ],
      closing: 'Atentamente,',
      signature: 'Daniela Ortiz',
      still_missing: [],
    },
  }),
  assessments: {
    has_profile: true,
    topics: [
      topic('US GAAP', 'us-gaap', 'technical', 92),
      topic('Excel para finanzas', 'excel-para-finanzas', 'technical', 88),
      topic(
        'Conciliación de cuentas',
        'conciliacion-de-cuentas',
        'technical',
        95,
      ),
      topic('NetSuite', 'netsuite', 'technical'),
      topic('Controles SOX', 'controles-sox', 'technical'),
      topic('Atención al detalle', 'atencion-al-detalle', 'interpersonal'),
    ],
  },
};
