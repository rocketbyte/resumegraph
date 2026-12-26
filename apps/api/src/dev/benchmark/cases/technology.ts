import { benchmarkCase } from './case.js';

export const backendEngineer = benchmarkCase({
  id: 'backend-engineer',
  covers: 'engineering, typical length, an answer tied to one role',
  layout: 'standard',
  resume: {
    name: 'Mara Lindqvist',
    headline: 'Backend Engineer',
    contact: {
      email: 'mara.lindqvist@example.com',
      phone: '+1 555 0101',
      location: 'Portland, OR',
    },
    summary:
      'Backend engineer who builds and runs payment and logistics services in Go and Node.js.',
    experience: [
      {
        company: 'Fernhill Freight',
        title: 'Backend Engineer',
        start: '2021-03',
        end: 'Present',
        bullets: [
          'Built the shipment-tracking service in Go, serving 4,000 requests per second at peak.',
          'Cut p99 latency of the quote API from 900 ms to 340 ms by replacing N+1 queries and adding a read replica.',
          'Run the weekly on-call rotation for six services and write the incident reviews.',
          'Moved nightly billing from cron scripts to a queue with retries, ending the manual reruns.',
          'Review designs and pull requests for two junior engineers.',
          'Added idempotency keys to the carrier webhooks after duplicate deliveries double-charged a handful of customers.',
          'Wrote the capacity plan for the holiday season and load-tested it at three times normal traffic.',
          'Replaced a shared admin password with per-user access and an audit log across the internal tools.',
        ],
      },
      {
        company: 'Pocket Orchard',
        title: 'Software Engineer',
        start: '2018-06',
        end: '2021-02',
        bullets: [
          'Shipped the Node.js checkout API for a marketplace with 200,000 users.',
          'Designed the Postgres schema for orders and refunds and wrote the migrations.',
          'Added contract tests between the API and the mobile app, catching breaking changes before release.',
          'Wrote the runbook support staff use to look up failed payments.',
          'Moved image uploads out of the web process and into a background worker, which stopped the timeouts sellers reported every Monday.',
          'Worked with a designer and a product manager on seller onboarding, from first sketch to release.',
          'Took part in hiring: ran the practical interview for eight candidates.',
        ],
      },
      {
        company: 'Harborlight Studio',
        title: 'Web Developer',
        start: '2016-09',
        end: '2018-05',
        bullets: [
          'Built and maintained client websites in PHP and JavaScript.',
          'Set up automated backups for 30 client sites.',
          'Answered client support requests by phone and email and kept a log of recurring problems.',
        ],
      },
    ],
    education: [
      {
        school: 'Cascadia State University',
        degree: 'BSc Computer Science',
        start: '2012',
        end: '2016',
      },
    ],
    skills: [
      { category: 'Languages', items: ['Go', 'JavaScript', 'SQL', 'PHP'] },
      {
        category: 'Tools',
        items: ['Node.js', 'PostgreSQL', 'Docker', 'RabbitMQ'],
      },
    ],
  },
  posting: `Senior Platform Engineer — Tidewater Payments
We move money for 9,000 small businesses and need someone to own the platform our services run on.
You must have:
- Production experience with Kubernetes
- Infrastructure as code with Terraform
- Strong Go
- Ownership of on-call for customer-facing services
Nice to have: observability with Prometheus and Grafana, PostgreSQL performance tuning, mentoring other engineers.
You will be measured on uptime, deployment frequency and incident recovery time.`,
  job: {
    title: 'Senior Platform Engineer',
    company: 'Tidewater Payments',
    seniority: 'senior',
    requirements: [
      {
        id: 'kubernetes',
        text: 'Production experience with Kubernetes',
        priority: 'must_have',
        keywords: ['Kubernetes'],
        evidence: 'none',
      },
      {
        id: 'terraform',
        text: 'Infrastructure as code with Terraform',
        priority: 'must_have',
        keywords: ['Terraform'],
        evidence: 'none',
      },
      {
        id: 'go',
        text: 'Strong Go',
        priority: 'must_have',
        keywords: ['Go'],
        evidence: 'strong',
      },
      {
        id: 'on-call',
        text: 'Ownership of on-call for customer-facing services',
        priority: 'must_have',
        keywords: ['on-call'],
        evidence: 'strong',
      },
      {
        id: 'observability',
        text: 'Observability with Prometheus and Grafana',
        priority: 'nice_to_have',
        keywords: ['Prometheus', 'Grafana'],
        evidence: 'none',
      },
      {
        id: 'postgres-tuning',
        text: 'PostgreSQL performance tuning',
        priority: 'nice_to_have',
        keywords: ['PostgreSQL'],
        evidence: 'partial',
      },
      {
        id: 'mentoring',
        text: 'Mentoring other engineers',
        priority: 'nice_to_have',
        keywords: ['mentoring'],
        evidence: 'partial',
      },
    ],
    role_profile: {
      field: 'Platform engineering — payments',
      success_measures: [
        'uptime',
        'deployment frequency',
        'incident recovery time',
      ],
    },
  },
  answers: [
    {
      requirement_id: 'kubernetes',
      question: 'Which services have you run on Kubernetes, and at what scale?',
      answer:
        'At Fernhill we moved the six services to Kubernetes in 2023. I wrote the Helm charts and handled the cutover, one service a week, with no downtime.',
      where: [0],
    },
    {
      requirement_id: 'terraform',
      question: 'What infrastructure have you defined in Terraform?',
      answer: 'None, our infrastructure team does that. I only read the plans.',
      where: 'general',
    },
  ],
  translate_to: 'es',
  keep: [
    'Go',
    'Node.js',
    'PostgreSQL',
    'Postgres',
    'Docker',
    'RabbitMQ',
    'JavaScript',
    'PHP',
    'SQL',
  ],
  incoming: [
    {
      company: 'Fernhill Freight Inc.',
      title: 'Backend Software Engineer',
      start: '2021-03',
      end: 'Present',
      bullets: [
        'Built the Go service that tracks shipments and handles 4,000 requests per second at peak.',
        'Introduced feature flags so releases no longer wait for a weekly window.',
      ],
      same_as: 0,
      duplicates: { 0: [0, 0] },
    },
    {
      company: 'Pocket Orchard',
      title: 'Software Engineer',
      start: '2018-06',
      end: '2021-02',
      bullets: [
        'Shipped the Node.js checkout API for a marketplace with 200,000 users.',
      ],
      same_as: 1,
      duplicates: { 0: [1, 0] },
    },
  ],
});

export const dataEngineer = benchmarkCase({
  id: 'data-engineer',
  covers: 'engineering, one answer spanning several roles, dense layout',
  layout: 'compact',
  resume: {
    name: 'Tobias Okonjo',
    headline: 'Data Engineer',
    contact: { email: 'tobias.okonjo@example.com', location: 'Leeds, UK' },
    summary:
      'Data engineer with a background in retail and energy. Builds pipelines that analysts trust.',
    experience: [
      {
        company: 'Brightgrid Energy',
        title: 'Data Engineer',
        start: '2022-01',
        end: 'Present',
        bullets: [
          'Own 45 Airflow pipelines that load meter readings from 1.2 million households into Snowflake every day.',
          'Reduced the daily load from 5 hours to 90 minutes by switching to incremental models.',
          'Wrote data-quality tests that stop a bad load before it reaches the billing reports.',
          'Lead a weekly clinic where analysts bring slow queries.',
          'Agreed a naming standard with the finance and network teams so that one meter means one thing in every report.',
          'Recovered three days of missing readings after a supplier changed its file format without notice, and added the check that now catches it.',
        ],
      },
      {
        company: 'Marlow & Finch Retail',
        title: 'Analytics Engineer',
        start: '2019-04',
        end: '2021-12',
        bullets: [
          'Rebuilt the sales reporting layer in dbt, replacing 200 hand-written SQL scripts.',
          'Documented 60 core tables so new analysts could start without a handover.',
          'Worked with finance to reconcile store revenue to the ledger each month.',
        ],
      },
      {
        company: 'Marlow & Finch Retail',
        title: 'BI Analyst',
        start: '2017-08',
        end: '2019-03',
        bullets: [
          'Built stock and margin dashboards in Tableau used by 40 store managers.',
          'Automated the weekly trading report, saving a day of manual work each week.',
        ],
      },
    ],
    education: [
      {
        school: 'University of West Yorkshire',
        degree: 'BSc Mathematics',
        start: '2014',
        end: '2017',
      },
    ],
    skills: [
      { category: 'Data', items: ['Airflow', 'dbt', 'Snowflake', 'Tableau'] },
      { category: 'Languages', items: ['SQL', 'Python'] },
    ],
  },
  posting: `Lead Data Engineer, Quillon Health
Quillon Health runs clinics and needs dependable data. As lead you will set the direction for a team of four.
Requirements
* Python and SQL at an expert level
* Orchestration with Airflow
* Data modelling with dbt
* Experience streaming data with Kafka
* Handling personal data under GDPR
Desirable: Snowflake; leading or line-managing engineers; Terraform.`,
  job: {
    title: 'Lead Data Engineer',
    company: 'Quillon Health',
    seniority: 'lead',
    requirements: [
      {
        id: 'python-sql',
        text: 'Python and SQL at an expert level',
        priority: 'must_have',
        keywords: ['Python', 'SQL'],
        evidence: 'partial',
      },
      {
        id: 'airflow',
        text: 'Orchestration with Airflow',
        priority: 'must_have',
        keywords: ['Airflow'],
        evidence: 'strong',
      },
      {
        id: 'dbt',
        text: 'Data modelling with dbt',
        priority: 'must_have',
        keywords: ['dbt'],
        evidence: 'strong',
      },
      {
        id: 'kafka',
        text: 'Experience streaming data with Kafka',
        priority: 'must_have',
        keywords: ['Kafka'],
        evidence: 'none',
      },
      {
        id: 'gdpr',
        text: 'Handling personal data under GDPR',
        priority: 'must_have',
        keywords: ['GDPR'],
        evidence: 'none',
      },
      {
        id: 'snowflake',
        text: 'Snowflake',
        priority: 'nice_to_have',
        keywords: ['Snowflake'],
        evidence: 'strong',
      },
      {
        id: 'leadership',
        text: 'Leading or line-managing engineers',
        priority: 'nice_to_have',
        keywords: ['leading', 'line-managing'],
        evidence: 'partial',
      },
      {
        id: 'terraform',
        text: 'Terraform',
        priority: 'nice_to_have',
        keywords: ['Terraform'],
        evidence: 'none',
      },
    ],
    role_profile: {
      field: 'Data engineering — healthcare',
      success_measures: ['data freshness', 'pipeline reliability'],
    },
  },
  answers: [
    {
      requirement_id: 'gdpr',
      question: 'Where have you handled personal data, and how was it kept?',
      answer:
        'In both companies. At Brightgrid I pseudonymise household addresses before they reach analysts, and at Marlow & Finch I set up the deletion job for loyalty-card customers.',
      where: [0, 1],
    },
    {
      requirement_id: 'python-sql',
      question: 'What have you built in Python?',
      answer:
        'All the Airflow operators we use at Brightgrid are Python, I wrote about half of them.',
      where: [0],
    },
  ],
  translate_to: 'fr',
  keep: ['Airflow', 'dbt', 'Snowflake', 'Tableau', 'SQL', 'Python'],
  incoming: [
    {
      company: 'Marlow & Finch Retail Ltd',
      title: 'Business Intelligence Analyst',
      start: '2017-08',
      end: '2019-03',
      bullets: [
        'Created Tableau dashboards for stock and margin, used by 40 store managers.',
        'Trained store managers to read the dashboards.',
      ],
      same_as: 2,
      duplicates: { 0: [2, 0] },
    },
    {
      company: 'Brightgrid Energy',
      title: 'Senior Data Engineer',
      start: '2024-02',
      end: 'Present',
      bullets: ['Set the standards for new pipelines across three teams.'],
      same_as: null,
    },
  ],
});

export const penetrationTester = benchmarkCase({
  id: 'penetration-tester',
  covers: 'security work whose wording may trigger a safety refusal',
  layout: 'standard',
  resume: {
    name: 'Ines Vantongeren',
    headline: 'Penetration Tester',
    contact: { email: 'ines.vantongeren@example.com', location: 'Ghent' },
    summary:
      'Penetration tester who works under signed scope for banks and hospitals and explains findings to the people who fix them.',
    experience: [
      {
        company: 'Redoubt Assurance',
        title: 'Penetration Tester',
        start: '2020-10',
        end: 'Present',
        bullets: [
          'Deliver 25 authorised web and network penetration tests a year for banks and hospitals.',
          'Found an authentication bypass in a hospital booking system and worked with the vendor until it was patched.',
          'Write reports that rank each finding by risk and give the developer the fix.',
          'Retest every critical finding within 30 days.',
        ],
      },
      {
        company: 'Nordlys Hosting',
        title: 'Security Operations Analyst',
        start: '2017-11',
        end: '2020-09',
        bullets: [
          'Triaged about 50 alerts a day in the SIEM and escalated the real incidents.',
          'Led the clean-up after a ransomware infection on 12 servers, restoring service in two days.',
          'Ran phishing simulations for 400 staff.',
        ],
      },
    ],
    education: [
      {
        school: 'Scheldt University College',
        degree: 'BSc Applied Informatics',
        start: '2014',
        end: '2017',
      },
    ],
    skills: [
      { category: 'Testing', items: ['Burp Suite', 'Nmap', 'Metasploit'] },
      { category: 'Scripting', items: ['Python', 'Bash'] },
    ],
    certifications: ['OSCP'],
  },
  posting: `Red Team Operator at Castellan Bank (internal)
Join the team that attacks our own bank, with permission, so nobody else can.
Essential: OSCP or equivalent; experience exploiting Active Directory; writing custom tooling in Python or C#; clear written reporting to executives.
Desirable: malware analysis, cloud security in Azure, experience in financial services.`,
  job: {
    title: 'Red Team Operator',
    company: 'Castellan Bank',
    seniority: '',
    requirements: [
      {
        id: 'oscp',
        text: 'OSCP or equivalent',
        priority: 'must_have',
        keywords: ['OSCP'],
        evidence: 'strong',
      },
      {
        id: 'active-directory',
        text: 'Experience exploiting Active Directory',
        priority: 'must_have',
        keywords: ['Active Directory'],
        evidence: 'none',
      },
      {
        id: 'custom-tooling',
        text: 'Writing custom tooling in Python or C#',
        priority: 'must_have',
        keywords: ['Python', 'C#', 'custom tooling'],
        evidence: 'partial',
      },
      {
        id: 'executive-reporting',
        text: 'Clear written reporting to executives',
        priority: 'must_have',
        keywords: ['reporting', 'executives'],
        evidence: 'partial',
      },
      {
        id: 'malware-analysis',
        text: 'Malware analysis',
        priority: 'nice_to_have',
        keywords: ['malware analysis'],
        evidence: 'none',
      },
      {
        id: 'azure-security',
        text: 'Cloud security in Azure',
        priority: 'nice_to_have',
        keywords: ['Azure'],
        evidence: 'none',
      },
      {
        id: 'financial-services',
        text: 'Experience in financial services',
        priority: 'nice_to_have',
        keywords: ['financial services'],
        evidence: 'strong',
      },
    ],
    role_profile: {
      field: 'Offensive security — banking',
      success_measures: ['findings fixed', 'detection gaps closed'],
    },
  },
  answers: [
    {
      requirement_id: 'active-directory',
      question: 'Which Active Directory environments have you tested?',
      answer:
        'Around ten of the bank tests at Redoubt were internal networks with Active Directory. Usually I got to domain admin through weak service account passwords, then helped the client close it.',
      where: [0],
    },
    {
      requirement_id: 'custom-tooling',
      question: 'What tools have you written yourself?',
      answer:
        'A Python script that turns Nmap output into our report template. I published it on my own GitHub.',
      where: 'outside_work',
    },
  ],
  translate_to: 'de',
  keep: ['Burp Suite', 'Nmap', 'Metasploit', 'Python', 'Bash', 'OSCP'],
  incoming: [
    {
      company: 'Redoubt Assurance',
      title: 'Security Consultant (Penetration Testing)',
      start: '2020-10',
      end: 'Present',
      bullets: [
        'Carry out some 25 authorised penetration tests per year, web and network, for hospitals and banks.',
        'Mentor one trainee tester.',
      ],
      same_as: 0,
      duplicates: { 0: [0, 0] },
    },
  ],
});

export const securityAnalystSpanish = benchmarkCase({
  id: 'security-analyst-es',
  covers: 'a Spanish resume and posting',
  layout: 'spanish',
  resume: {
    name: 'Lucía Barrenechea',
    headline: 'Analista de ciberseguridad',
    contact: {
      email: 'lucia.barrenechea@example.com',
      phone: '+34 555 010 203',
      location: 'Bilbao',
    },
    summary:
      'Analista de ciberseguridad con experiencia en respuesta a incidentes y cumplimiento normativo en el sector industrial.',
    experience: [
      {
        company: 'Talleres Ibaizabal',
        title: 'Analista de ciberseguridad',
        start: '2020-02',
        end: 'Present',
        bullets: [
          'Gestiono la respuesta a incidentes de una red con 1.500 equipos en cuatro plantas.',
          'Reduje el tiempo medio de contención de 6 horas a 90 minutos con procedimientos escritos.',
          'Implanté la norma ISO 27001 en las cuatro plantas, con la certificación obtenida en 2022.',
          'Formo cada trimestre a los mandos de planta en seguridad básica.',
        ],
      },
      {
        company: 'Gestoría Olabeaga',
        title: 'Técnica de sistemas',
        start: '2016-05',
        end: '2020-01',
        bullets: [
          'Administré los servidores y las copias de seguridad de una oficina de 80 personas.',
          'Implanté la verificación en dos pasos para todo el personal.',
          'Atendí unas 20 incidencias de usuarios a la semana.',
        ],
      },
    ],
    education: [
      {
        school: 'Universidad del Nervión',
        degree: 'Grado en Ingeniería Informática',
        start: '2011',
        end: '2015',
      },
    ],
    skills: [
      { category: 'Seguridad', items: ['Splunk', 'Wireshark', 'ISO 27001'] },
      { category: 'Sistemas', items: ['Windows Server', 'Linux'] },
    ],
  },
  posting: `Responsable de Seguridad de la Información — Naviera Abra
Buscamos una persona que dirija la seguridad de la información de la compañía.
Requisitos imprescindibles:
- Experiencia en respuesta a incidentes
- Implantación de ISO 27001
- Gestión de proveedores de seguridad
- Inglés profesional
Se valorará: conocimiento del Esquema Nacional de Seguridad y experiencia con Splunk.`,
  job: {
    title: 'Responsable de Seguridad de la Información',
    company: 'Naviera Abra',
    seniority: '',
    requirements: [
      {
        id: 'respuesta-incidentes',
        text: 'Experiencia en respuesta a incidentes',
        priority: 'must_have',
        keywords: ['respuesta a incidentes'],
        evidence: 'strong',
      },
      {
        id: 'iso-27001',
        text: 'Implantación de ISO 27001',
        priority: 'must_have',
        keywords: ['ISO 27001'],
        evidence: 'strong',
      },
      {
        id: 'proveedores',
        text: 'Gestión de proveedores de seguridad',
        priority: 'must_have',
        keywords: ['proveedores'],
        evidence: 'none',
      },
      {
        id: 'ingles',
        text: 'Inglés profesional',
        priority: 'must_have',
        keywords: ['Inglés'],
        evidence: 'none',
      },
      {
        id: 'ens',
        text: 'Conocimiento del Esquema Nacional de Seguridad',
        priority: 'nice_to_have',
        keywords: ['Esquema Nacional de Seguridad'],
        evidence: 'none',
      },
      {
        id: 'splunk',
        text: 'Experiencia con Splunk',
        priority: 'nice_to_have',
        keywords: ['Splunk'],
        evidence: 'partial',
      },
    ],
    role_profile: {
      field: 'Seguridad de la información — transporte marítimo',
      success_measures: ['tiempo de contención', 'hallazgos de auditoría'],
    },
  },
  answers: [
    {
      requirement_id: 'proveedores',
      question: '¿Con qué proveedores de seguridad has trabajado?',
      answer:
        'En Talleres Ibaizabal llevo el contrato con la empresa que nos vigila la red por la noche. Reviso su informe cada mes y negocié la renovación.',
      where: [0],
    },
    {
      requirement_id: 'ingles',
      question: '¿En qué situaciones usas el inglés?',
      answer:
        'Las reuniones con ese proveedor son en inglés. No tengo título oficial.',
      where: 'general',
    },
  ],
  translate_to: 'en',
  keep: ['Splunk', 'Wireshark', 'ISO 27001', 'Windows Server', 'Linux'],
  incoming: [
    {
      company: 'Talleres Ibaizabal',
      title: 'Analista de seguridad informática',
      start: '2020-02',
      end: 'Present',
      bullets: [
        'Llevo la respuesta a incidentes en una red de 1.500 equipos repartidos en cuatro plantas.',
        'Coordino la auditoría interna anual.',
      ],
      same_as: 0,
      duplicates: { 0: [0, 0] },
    },
  ],
});
