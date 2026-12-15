/*
 * Full sample resumes for the template previews (#154): more than a page of
 * material each, so every template can be filled to exactly one page by
 * trimming (`render.mts`). Every person, employer and figure is invented;
 * contact details use reserved example domains and 555 numbers.
 */
import type { ResumeObject } from '@resumegraph/core';

type Sample = Omit<
  ResumeObject,
  'section_headings' | 'custom_sections' | 'courses' | 'passions'
> & {
  /** Extra material, the first to go when a template is dense. */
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
        heading: 'Volunteering',
        author: 'candidate',
        entries: volunteering.map((v) => ({ ...v, bullets: [] })),
      },
    ],
    passions: [],
  }) as unknown as ResumeObject;

const software = resume({
  name: 'Daniel Okafor',
  headline: 'Senior Software Engineer',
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
    'Backend engineer with nine years building payment and logistics platforms in TypeScript and Go. Designs services other teams depend on, keeps them fast under load, and mentors engineers through code review and on-call.',
  experience: [
    {
      company: 'Northwind Payments',
      title: 'Senior Software Engineer',
      location: 'San Francisco, CA',
      start: '2021-03',
      end: 'Present',
      bullets: [
        'Designed the payouts API used by four product teams, handling about 300k requests a day.',
        'Rewrote the settlement service in Go, cutting p95 latency from 820 ms to 310 ms.',
        'Led the move from nightly batch to event-driven reconciliation on Kafka.',
        'Mentored five engineers; two were promoted within eighteen months.',
      ],
      tech: ['Go', 'TypeScript', 'PostgreSQL', 'Kafka', 'AWS'],
    },
    {
      company: 'Brightline Freight',
      title: 'Software Engineer',
      location: 'Oakland, CA',
      start: '2018-01',
      end: '2021-02',
      bullets: [
        'Built the shipment-tracking pipeline processing 2M events a day.',
        'Introduced contract tests between eight services, halving integration bugs.',
        'Ran a 2 TB PostgreSQL cluster with zero-downtime schema migrations.',
      ],
      tech: ['Node.js', 'PostgreSQL', 'Redis'],
    },
    {
      company: 'Lumen Studio',
      title: 'Backend Developer',
      location: 'Berkeley, CA',
      start: '2015-06',
      end: '2017-12',
      bullets: [
        'Shipped REST services for retail clients with 99.9% uptime.',
        'Automated deployments with Terraform, from two hours to ten minutes.',
        'Built the reporting module used by 40 client accounts.',
      ],
      tech: ['Node.js', 'MySQL', 'Terraform'],
    },
    {
      company: 'Civic Data Lab',
      title: 'Software Engineering Intern',
      location: 'Berkeley, CA',
      start: '2014-06',
      end: '2015-05',
      bullets: [
        'Built a public transit dashboard viewed by 12k residents a month.',
        'Cleaned and published three open city datasets.',
      ],
      tech: ['Python'],
    },
  ],
  education: [
    {
      school: 'University of California, Berkeley',
      degree: 'B.S.',
      field: 'Computer Science',
      location: 'Berkeley, CA',
      start: '2011',
      end: '2015',
    },
  ],
  skills: [
    { category: 'Languages', items: ['Go', 'TypeScript', 'Python', 'SQL'] },
    {
      category: 'Platforms',
      items: ['AWS', 'Kubernetes', 'Terraform', 'Docker'],
    },
    { category: 'Data', items: ['PostgreSQL', 'Kafka', 'Redis'] },
    {
      category: 'Practices',
      items: ['API design', 'Code review', 'On-call', 'Mentoring'],
    },
  ],
  certifications: [
    'AWS Certified Solutions Architect – Associate (2022)',
    'Certified Kubernetes Application Developer (2021)',
  ],
  achievements: [
    {
      title: 'Engineering Excellence Award',
      description: 'Northwind Payments, 2023, for the settlement rewrite.',
    },
    {
      title: 'Conference speaker',
      description: 'GopherCon 2022, "Reconciling money with events".',
    },
  ],
  languages: [
    { name: 'English', level: 'native' },
    { name: 'Yoruba', level: 'fluent' },
  ],
  volunteering: [
    {
      title: 'Code for Oakland',
      detail: 'Mentor, 2019 – present. Weekly help nights for new developers.',
    },
    {
      title: 'Bay Area Food Bank',
      detail: 'Built the volunteer-shift scheduler used by 800 volunteers.',
    },
  ],
  courses: [
    {
      title: 'Distributed Systems',
      description: 'MIT OpenCourseWare 6.824, 2020.',
    },
    { title: 'Leading Engineering Teams', description: 'Reforge, 2023.' },
  ],
});

const designer = resume({
  name: 'Lucía Fernández',
  headline: 'Product Designer',
  contact: {
    email: 'lucia.fernandez@example.com',
    phone: '(312) 555-0187',
    location: 'Chicago, IL',
  },
  links: [{ label: 'luciafernandez.design', url: 'https://example.com' }],
  summary:
    'Product designer with eight years shaping web and mobile products for health and retail. Turns research into simple flows, builds design systems teams actually use, and works closely with engineering from sketch to release.',
  experience: [
    {
      company: 'Harbor Health',
      title: 'Senior Product Designer',
      location: 'Chicago, IL',
      start: '2021-04',
      end: 'Present',
      bullets: [
        'Redesigned appointment booking; completion rose from 61% to 84%.',
        'Built the design system now used across three apps and 40 screens.',
        'Ran 30 patient interviews a year and shared findings with product leads.',
        'Paired with engineers on accessibility, reaching WCAG 2.2 AA.',
      ],
      tech: ['Figma', 'Maze', 'Storybook'],
    },
    {
      company: 'Canvas & Co.',
      title: 'Product Designer',
      location: 'Chicago, IL',
      start: '2018-02',
      end: '2021-03',
      bullets: [
        'Led checkout redesign for a retail client, lifting conversion 18%.',
        'Created the mobile app from first sketch to App Store launch.',
        'Introduced weekly design critiques across a team of nine.',
      ],
      tech: ['Figma', 'Principle'],
    },
    {
      company: 'Fieldnote Agency',
      title: 'UI Designer',
      location: 'Milwaukee, WI',
      start: '2016-01',
      end: '2018-01',
      bullets: [
        'Designed marketing sites and dashboards for 20 clients.',
        'Built a reusable icon set of 180 icons.',
        'Prototyped interactions for usability tests with clients.',
      ],
      tech: ['Sketch', 'After Effects'],
    },
    {
      company: 'Studio Norte',
      title: 'Graphic Designer',
      location: 'Milwaukee, WI',
      start: '2014-06',
      end: '2015-12',
      bullets: [
        'Produced brand identities for local restaurants and shops.',
        'Prepared print files for posters, menus and packaging.',
      ],
      tech: [],
    },
  ],
  education: [
    {
      school: 'School of the Art Institute of Chicago',
      degree: 'BFA',
      field: 'Visual Communication Design',
      start: '2010',
      end: '2014',
    },
  ],
  skills: [
    {
      category: 'Design',
      items: ['Interaction design', 'Design systems', 'Prototyping'],
    },
    {
      category: 'Research',
      items: ['Interviews', 'Usability testing', 'Journey mapping'],
    },
    { category: 'Tools', items: ['Figma', 'Maze', 'Adobe CC'] },
    { category: 'Craft', items: ['Typography', 'Illustration', 'Motion'] },
  ],
  certifications: [
    'Nielsen Norman Group UX Certification (2020)',
    'Accessibility Specialist, IAAP CPACC (2022)',
  ],
  achievements: [
    {
      title: 'Core77 Design Award, notable',
      description: 'Interaction category, 2022, for patient booking.',
    },
  ],
  languages: [
    { name: 'Spanish', level: 'native' },
    { name: 'English', level: 'fluent' },
    { name: 'Portuguese', level: 'intermediate' },
  ],
  volunteering: [
    {
      title: 'Design for Good Chicago',
      detail: 'Pro bono design for neighborhood nonprofits, 2019 – present.',
    },
    {
      title: 'AIGA Chicago',
      detail: 'Portfolio reviewer for students, twice a year.',
    },
  ],
  courses: [
    { title: 'Inclusive Design', description: 'IDEO U, 2021.' },
    {
      title: 'Advanced Prototyping in Figma',
      description: 'Figma Config workshop, 2023.',
    },
  ],
});

const finance = resume({
  name: 'Margaret Chen',
  headline: 'Senior Financial Analyst',
  contact: {
    email: 'margaret.chen@example.com',
    phone: '(212) 555-0119',
    location: 'New York, NY',
  },
  links: [{ label: 'linkedin.com/in/mchen', url: 'https://example.com' }],
  summary:
    'Financial analyst with seven years in corporate FP&A and investment banking. Builds the models leadership decides with, explains variances in plain language, and shortens close and forecast cycles through better tooling.',
  experience: [
    {
      company: 'Meridian Consumer Brands',
      title: 'Senior Financial Analyst',
      location: 'New York, NY',
      start: '2021-07',
      end: 'Present',
      bullets: [
        'Own the $420M annual operating plan and the monthly reforecast.',
        'Cut the monthly close from eight days to five by automating reconciliations.',
        'Built the pricing model behind a 4% margin gain across two categories.',
        'Present monthly results to the CFO and regional leadership.',
      ],
      tech: ['Excel', 'Power BI', 'NetSuite'],
    },
    {
      company: 'Hollis & Grant',
      title: 'Investment Banking Analyst',
      location: 'New York, NY',
      start: '2018-07',
      end: '2021-06',
      bullets: [
        'Modeled seven closed transactions worth $1.9B in total.',
        'Prepared board materials and buyer outreach for sell-side mandates.',
        'Ran due diligence data rooms for three acquisitions.',
      ],
      tech: ['Excel', 'FactSet', 'Capital IQ'],
    },
    {
      company: 'Atlas Retail Group',
      title: 'Financial Analyst',
      location: 'Jersey City, NJ',
      start: '2017-06',
      end: '2018-06',
      bullets: [
        'Tracked store-level profitability for 120 locations.',
        'Built a weekly sales dashboard used by district managers.',
      ],
      tech: ['Excel', 'SQL'],
    },
    {
      company: 'Brookfield Advisory',
      title: 'Summer Analyst',
      location: 'New York, NY',
      start: '2016-06',
      end: '2016-08',
      bullets: [
        'Built comparable-company analyses for two industrial clients.',
        'Cleaned and reconciled five years of client sales data.',
      ],
      tech: [],
    },
  ],
  education: [
    {
      school: 'New York University, Stern School of Business',
      degree: 'B.S.',
      field: 'Finance and Accounting',
      start: '2013',
      end: '2017',
    },
  ],
  skills: [
    {
      category: 'Finance',
      items: ['FP&A', 'Valuation', 'Forecasting', 'Variance analysis'],
    },
    { category: 'Tools', items: ['Excel', 'Power BI', 'NetSuite', 'SQL'] },
    {
      category: 'Communication',
      items: ['Board reporting', 'Executive briefings'],
    },
  ],
  certifications: [
    'CFA Level II Candidate',
    'Financial Modeling & Valuation Analyst, CFI (2019)',
  ],
  achievements: [
    {
      title: 'President’s Club',
      description: 'Meridian Consumer Brands, 2023.',
    },
  ],
  languages: [
    { name: 'English', level: 'native' },
    { name: 'Mandarin', level: 'fluent' },
  ],
  volunteering: [
    {
      title: 'Junior Achievement of New York',
      detail: 'Financial literacy volunteer for high school classes.',
    },
    {
      title: 'NYU Stern Alumni Mentoring',
      detail: 'Mentor to two finance students a year.',
    },
  ],
  courses: [
    {
      title: 'Advanced Excel Modeling',
      description: 'Wall Street Prep, 2020.',
    },
    { title: 'SQL for Data Analysis', description: 'Mode Analytics, 2022.' },
  ],
});

const nurse = resume({
  name: 'Priya Raghunathan',
  headline: 'Registered Nurse, Critical Care',
  contact: {
    email: 'p.raghunathan@example.com',
    phone: '(312) 555-0148',
    location: 'Chicago, IL',
  },
  links: [
    { label: 'linkedin.com/in/praghunathan', url: 'https://example.com' },
  ],
  summary:
    'Critical care nurse with nine years in trauma and post-surgical ICUs. Charge nurse on nights, precepts new graduates, and leads the unit’s work on handover safety and sepsis response.',
  experience: [
    {
      company: 'Riverbend Medical Center',
      title: 'Charge Nurse, Intensive Care',
      location: 'Chicago, IL',
      start: '2021-03',
      end: 'Present',
      bullets: [
        'Run a 14-bed unit on night shift; cut handover time 22% by rewriting the SBAR checklist.',
        'Led the sepsis bundle rollout across three units; time to antibiotics fell from 74 to 41 minutes.',
        'Coordinate bed flow with the emergency department and surgery.',
        'Serve on the unit’s falls-prevention committee.',
      ],
      tech: [],
    },
    {
      company: 'St. Alder Hospital',
      title: 'Staff Nurse, Surgical ICU',
      location: 'Evanston, IL',
      start: '2017-06',
      end: '2021-02',
      bullets: [
        'Precepted 11 new graduates through their first rotation; all 11 retained at one year.',
        'Cared for post-cardiac and transplant patients on ventilators and CRRT.',
        'Sat on the falls-prevention committee; unit falls per 1,000 patient-days fell from 3.1 to 1.4.',
      ],
      tech: [],
    },
    {
      company: 'Lakeshore Community Hospital',
      title: 'Medical–Surgical Nurse',
      location: 'Chicago, IL',
      start: '2015-08',
      end: '2017-05',
      bullets: [
        'Carried a six-patient assignment on a 32-bed floor; charge relief on weekends.',
        'Taught discharge education to patients and families.',
      ],
      tech: [],
    },
  ],
  education: [
    {
      school: 'University of Illinois Chicago',
      degree: 'BSN',
      field: 'Nursing',
      start: '2011',
      end: '2015',
    },
  ],
  skills: [
    {
      category: 'Clinical',
      items: ['ACLS', 'BLS', 'Ventilator management', 'CRRT', 'Triage'],
    },
    { category: 'Systems', items: ['Epic', 'Cerner', 'CPOE'] },
    {
      category: 'Leadership',
      items: ['Precepting', 'Charge relief', 'Quality audits'],
    },
  ],
  certifications: [
    'CCRN — Adult Critical Care (2019)',
    'TNCC — Trauma Nursing Core Course (2018)',
    'Illinois Registered Nurse License',
  ],
  achievements: [
    {
      title: 'DAISY Award for Extraordinary Nurses',
      description: 'Riverbend Medical Center, 2022.',
    },
  ],
  languages: [
    { name: 'English', level: 'native' },
    { name: 'Tamil', level: 'fluent' },
  ],
  volunteering: [
    {
      title: 'Chicago Free Clinic',
      detail: 'Volunteer nurse, one Saturday a month since 2018.',
    },
    {
      title: 'American Red Cross',
      detail: 'Blood drive and disaster shelter volunteer.',
    },
  ],
  courses: [
    { title: 'Critical Care Pharmacology', description: 'AACN, 2021.' },
    {
      title: 'Leadership for Charge Nurses',
      description: 'Riverbend Medical Center, 2022.',
    },
  ],
});

const operations = resume({
  name: 'Robert Hayes',
  headline: 'Director of Operations',
  contact: {
    email: 'robert.hayes@example.com',
    phone: '(617) 555-0163',
    location: 'Boston, MA',
  },
  links: [{ label: 'linkedin.com/in/roberthayes', url: 'https://example.com' }],
  summary:
    'Operations leader with fifteen years running distribution and manufacturing networks. Builds teams that hit service targets at lower cost, and brings lean methods, clear metrics and steady communication to growing companies.',
  experience: [
    {
      company: 'Cobalt Home Goods',
      title: 'Director of Operations',
      location: 'Boston, MA',
      start: '2019-02',
      end: 'Present',
      bullets: [
        'Lead three distribution centers and 420 people across the Northeast.',
        'Raised on-time delivery from 88% to 97% while cutting cost per order 12%.',
        'Opened a 300,000 sq ft facility on schedule and $1.2M under budget.',
        'Introduced a weekly operating review adopted by every site.',
      ],
      tech: [],
    },
    {
      company: 'Granite Manufacturing',
      title: 'Plant Operations Manager',
      location: 'Worcester, MA',
      start: '2013-05',
      end: '2019-01',
      bullets: [
        'Ran a 180-person plant producing $95M a year in components.',
        'Cut scrap 31% through a lean and 5S program across four lines.',
        'Achieved ISO 9001 recertification with zero major findings.',
      ],
      tech: [],
    },
    {
      company: 'Harbor Logistics',
      title: 'Operations Supervisor',
      location: 'Providence, RI',
      start: '2009-06',
      end: '2013-04',
      bullets: [
        'Supervised 60 associates on second shift in a 24-hour warehouse.',
        'Reduced picking errors 40% with a new slotting plan.',
      ],
      tech: [],
    },
  ],
  education: [
    {
      school: 'Northeastern University',
      degree: 'MBA',
      field: 'Operations Management',
      start: '2014',
      end: '2016',
    },
    {
      school: 'University of Rhode Island',
      degree: 'B.S.',
      field: 'Industrial Engineering',
      start: '2005',
      end: '2009',
    },
  ],
  skills: [
    {
      category: 'Operations',
      items: ['Lean', 'Six Sigma', 'S&OP', 'Capacity planning'],
    },
    {
      category: 'Leadership',
      items: ['Multi-site teams', 'Budgeting', 'Hiring'],
    },
    { category: 'Systems', items: ['SAP', 'Manhattan WMS', 'Tableau'] },
  ],
  certifications: ['Lean Six Sigma Black Belt (2015)', 'APICS CSCP (2017)'],
  achievements: [
    {
      title: 'Operator of the Year',
      description: 'Cobalt Home Goods, 2021.',
    },
  ],
  languages: [{ name: 'English', level: 'native' }],
  volunteering: [
    {
      title: 'Greater Boston Food Bank',
      detail: 'Advised on warehouse layout; throughput rose 25%.',
    },
    {
      title: 'SCORE Boston',
      detail: 'Operations mentor to small-business owners.',
    },
  ],
  courses: [
    {
      title: 'Supply Chain Analytics',
      description: 'MITx MicroMasters, 2018.',
    },
    { title: 'Leading People and Teams', description: 'Coursera, 2020.' },
  ],
});

const teacher = resume({
  name: 'Amara Nwosu',
  headline: 'High School Science Teacher',
  contact: {
    email: 'amara.nwosu@example.com',
    phone: '(512) 555-0174',
    location: 'Austin, TX',
  },
  links: [],
  summary:
    'Science teacher with ten years teaching chemistry and biology to grades 9–12. Designs lab-centred lessons, mentors new teachers, and has raised pass rates in every course taught through clear goals and steady feedback.',
  experience: [
    {
      company: 'Westlake High School',
      title: 'Chemistry Teacher and Department Lead',
      location: 'Austin, TX',
      start: '2019-08',
      end: 'Present',
      bullets: [
        'Teach five sections of chemistry and AP Chemistry, about 140 students a year.',
        'Raised the AP pass rate from 58% to 81% over four years.',
        'Lead a department of eight; rebuilt the shared lab curriculum.',
        'Mentor two first-year teachers each year.',
      ],
      tech: [],
    },
    {
      company: 'Eastside Early College',
      title: 'Biology Teacher',
      location: 'Austin, TX',
      start: '2015-08',
      end: '2019-06',
      bullets: [
        'Taught biology and environmental science to grades 9 and 10.',
        'Started the school’s science fair; entries grew from 12 to 70.',
        'Wrote a field-study unit with the city’s parks department.',
      ],
      tech: [],
    },
    {
      company: 'Austin Independent School District',
      title: 'Student Teacher',
      location: 'Austin, TX',
      start: '2014-08',
      end: '2015-05',
      bullets: [
        'Co-taught integrated science for two semesters.',
        'Planned and led a six-week unit on chemical reactions.',
      ],
      tech: [],
    },
    {
      company: 'Aggie Learning Center',
      title: 'Chemistry Tutor',
      location: 'College Station, TX',
      start: '2012-01',
      end: '2014-05',
      bullets: [
        'Tutored 30 undergraduates a semester in general chemistry.',
        'Wrote practice problem sets used in weekly review sessions.',
      ],
      tech: [],
    },
  ],
  education: [
    {
      school: 'The University of Texas at Austin',
      degree: 'M.Ed.',
      field: 'Science Education',
      start: '2016',
      end: '2018',
    },
    {
      school: 'Texas A&M University',
      degree: 'B.S.',
      field: 'Chemistry',
      start: '2010',
      end: '2014',
    },
  ],
  skills: [
    {
      category: 'Teaching',
      items: ['Lab instruction', 'Curriculum design', 'Differentiation'],
    },
    {
      category: 'Assessment',
      items: ['AP preparation', 'Standards-based grading'],
    },
    { category: 'Tools', items: ['Google Classroom', 'Canvas', 'Vernier'] },
  ],
  certifications: [
    'Texas Educator Certificate, Science 7–12',
    'AP Chemistry Summer Institute (2020)',
  ],
  achievements: [
    {
      title: 'Teacher of the Year',
      description: 'Westlake High School, 2022.',
    },
  ],
  languages: [
    { name: 'English', level: 'native' },
    { name: 'Igbo', level: 'advanced' },
  ],
  volunteering: [
    {
      title: 'Austin Science Olympiad',
      detail: 'Event coordinator, 2017 – present.',
    },
    {
      title: 'Girls in STEM Saturdays',
      detail: 'Leads monthly chemistry workshops.',
    },
  ],
  courses: [
    { title: 'Teaching AP Chemistry', description: 'College Board, 2020.' },
    {
      title: 'Restorative Practices in Schools',
      description: 'Region 13, 2021.',
    },
  ],
});

const marketing = resume({
  name: 'Hannah Brooks',
  headline: 'Marketing Manager',
  contact: {
    email: 'hannah.brooks@example.com',
    phone: '(206) 555-0161',
    location: 'Seattle, WA',
  },
  links: [{ label: 'hannahbrooks.io', url: 'https://example.com' }],
  summary:
    'B2B marketing manager with eight years growing pipeline through content, lifecycle email and paid search. Plans campaigns from brief to report and works hand in hand with sales on what the numbers mean.',
  experience: [
    {
      company: 'Fieldstone Software',
      title: 'Marketing Manager',
      location: 'Seattle, WA',
      start: '2021-02',
      end: 'Present',
      bullets: [
        'Grew marketing-sourced pipeline 64% in two years.',
        'Rebuilt nurture emails; demo requests rose 38%.',
        'Manage a $1.4M annual budget across paid, events and content.',
        'Lead a team of four marketers and two agencies.',
      ],
      tech: ['HubSpot', 'Salesforce', 'GA4'],
    },
    {
      company: 'Arcwell Media',
      title: 'Content Lead',
      location: 'Seattle, WA',
      start: '2018-05',
      end: '2021-01',
      bullets: [
        'Launched a newsletter that reached 40,000 readers.',
        'Published 120 articles a year; organic traffic tripled.',
        'Started a webinar series averaging 600 attendees.',
      ],
      tech: ['WordPress', 'Ahrefs'],
    },
    {
      company: 'Lumen Goods',
      title: 'Marketing Coordinator',
      location: 'Portland, OR',
      start: '2016-06',
      end: '2018-04',
      bullets: [
        'Ran paid search on a $30K monthly budget.',
        'Coordinated three trade shows a year.',
      ],
      tech: ['Google Ads'],
    },
  ],
  education: [
    {
      school: 'University of Washington',
      degree: 'B.A.',
      field: 'Communications',
      start: '2012',
      end: '2016',
    },
  ],
  skills: [
    {
      category: 'Channels',
      items: ['Paid search', 'Email', 'Content', 'Events'],
    },
    { category: 'Tools', items: ['HubSpot', 'Salesforce', 'GA4', 'Figma'] },
    { category: 'Analysis', items: ['Attribution', 'A/B testing', 'SQL'] },
  ],
  certifications: [
    'Google Ads Search Certification (2023)',
    'HubSpot Inbound Marketing (2022)',
  ],
  achievements: [
    {
      title: 'Speaker, B2B Marketing Summit',
      description: '2024, "Nurture that sales teams read".',
    },
  ],
  languages: [
    { name: 'English', level: 'native' },
    { name: 'French', level: 'intermediate' },
  ],
  volunteering: [
    {
      title: 'Seattle Public Library Foundation',
      detail: 'Ran the annual giving email campaign pro bono.',
    },
    {
      title: 'Women in Marketing Seattle',
      detail: 'Organizes quarterly meetups.',
    },
  ],
  courses: [
    { title: 'Marketing Analytics', description: 'Wharton Online, 2022.' },
    { title: 'Brand Strategy', description: 'Section, 2023.' },
  ],
});

/** Which sample each template shows: a field that suits its look. */
export const SAMPLE_FOR: Record<string, ResumeObject> = {
  compact: software,
  engineer: software,
  modern: software,
  split: software,
  prism: software,
  creative: designer,
  stylish: designer,
  hipster: designer,
  curve: designer,
  portrait: designer,
  elegant: finance,
  'elegant-logos': finance,
  meridian: finance,
  cobalt: finance,
  harvard: nurse,
  'double-column-logos': nurse,
  timeline: nurse,
  executive: operations,
  crimson: operations,
  polished: operations,
  alta: operations,
  academic: teacher,
  scholar: teacher,
  'double-column': teacher,
  ivy: teacher,
  classic: marketing,
  contemporary: marketing,
  ledger: finance,
  terminal: software,
  poster: marketing,
  tiles: designer,
  regent: operations,
  gazette: marketing,
  sandstone: teacher,
  clinic: nurse,
  'index-grid': designer,
  facet: marketing,
  nord: software,
  atelier: designer,
  blueprint: operations,
  ribbon: marketing,
  keystone: operations,
  marker: teacher,
  plate: marketing,
  aurora: designer,
  forge: operations,
  bistro: marketing,
  matrix: software,
  campus: teacher,
  civic: operations,
  duo: finance,
  frame: finance,
  halo: marketing,
  reel: marketing,
  fern: operations,
  balance: operations,
  passport: teacher,
  block: designer,
  lab: nurse,
  haven: nurse,
  fold: operations,
};
