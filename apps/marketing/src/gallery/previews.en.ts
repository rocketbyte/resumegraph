import type { TemplatePreview } from './types.js';

/**
 * One invented candidate per template, for the gallery on the home page.
 *
 * INVENTED, and the reason is the same one the mocks above carry: a page whose
 * promise is that it will not fabricate a candidate's experience cannot
 * advertise itself with somebody's real resume. Nobody here is a customer, a
 * testimonial, or a person — which is also why the gallery publishes no
 * structured data about them. Telling a search engine that four fabricated
 * people are real is not an SEO tactic, it is a false claim.
 *
 * A different career per template, on purpose. Seventeen renderings of one
 * resume would show the templates and say nothing about whose resume they are
 * for.
 *
 * Kept SHORT deliberately. These panels are read at a glance, and every line
 * here is paid for on the most important page of the site — see the gallery's
 * weight budget in `render.spec.ts`.
 */
/*
 * Every section a template can draw, so a preview exercises the whole layout
 * rather than the three sections that happen to be easy. The shape mirrors
 * `ResumeObject` in `libs/core` — summary, links, experience with bullets and
 * tech, education, skills, certifications and a custom section — because a
 * preview that omits a section is a preview of a template that does not exist.
 */
export const PREVIEWS_EN: Record<string, TemplatePreview> = {
  harvard: {
    name: 'Priya Raghunathan',
    role: 'Registered Nurse · Critical Care',
    contact: 'p.raghunathan@example.com · (312) 555-0148 · Chicago, IL',
    summary:
      'ICU nurse of nine years and charge shift lead, working trauma and post-surgical recovery in a level II unit. Precepts new graduates and owns the unit’s handover protocol.',
    experience: [
      {
        title: 'Charge Nurse, Intensive Care',
        org: 'Riverbend Medical Center · Chicago, IL',
        dates: '2021-03 — Present',
        bullets: [
          'Run a 14-bed unit across night shift; cut handover time 22% by rewriting the SBAR checklist.',
          'Led the sepsis-bundle rollout across three units; time-to-antibiotic down from 74 to 41 minutes.',
        ],
      },
      {
        title: 'Staff Nurse, Surgical ICU',
        org: 'St. Alder Hospital · Evanston, IL',
        dates: '2017-06 — 2021-02',
        bullets: [
          'Precepted 11 new graduates through their first rotation; all 11 retained at one year.',
          'Sat on the falls-prevention committee; unit falls per 1,000 patient-days fell 3.1 to 1.4.',
        ],
      },
      {
        title: 'Medical–Surgical Nurse',
        org: 'Lakeshore Community Hospital',
        dates: '2015-08 — 2017-05',
        bullets: [
          'Carried a 6-patient assignment on a 32-bed floor; charge relief on weekends.',
        ],
      },
    ],
    education: [
      {
        degree: 'BSN, Nursing',
        school: 'University of Illinois Chicago',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Clinical',
        items: 'ACLS · BLS · Ventilator management · Triage',
      },
      { group: 'Systems', items: 'Epic · Cerner · CPOE' },
      { group: 'Leadership', items: 'Preceptorship · Charge relief · Audit' },
    ],
    links: [
      { label: 'linkedin.com/in/praghunathan', url: 'https://example.com' },
    ],
    certifications: [
      'CCRN — Adult Critical Care (2019)',
      'TNCC — Trauma Nursing Core Course (2018)',
    ],
    custom: [
      {
        heading: 'Committees',
        entries: [
          {
            title: 'Falls Prevention Committee',
            detail: 'Unit representative, 2019 — 2022',
          },
        ],
      },
    ],
  },
  executive: {
    name: 'Marcus Adeyemi',
    role: 'Director of Operations',
    contact: 'm.adeyemi@example.com · (404) 555-0172 · Atlanta, GA',
    summary:
      'Operations leader scaling regional logistics through fast growth. Owns P&L, network design and the vendor book across four depots and 180 staff.',
    experience: [
      {
        title: 'Director of Operations',
        org: 'Northgate Distribution',
        dates: '2020-01 — Present',
        bullets: [
          'Grew throughput 3× on flat headcount; on-time delivery 91% → 98%.',
          'Rebuilt the carrier mix and renegotiated 14 contracts; freight cost per unit down 19%.',
          'Stood up an S&OP cadence across sales and supply; forecast error 28% → 11%.',
        ],
      },
      {
        title: 'Regional Operations Manager',
        org: 'Vessel Freight',
        dates: '2016-08 — 2019-12',
        bullets: [
          'Opened four depots on schedule; owned a $12M regional budget.',
          'Cut agency labour from 31% to 8% of hours by building an internal bench.',
        ],
      },
      {
        title: 'Operations Supervisor',
        org: 'Copperline Logistics',
        dates: '2013-04 — 2016-07',
        bullets: [
          'Ran a 60-person shift across two shifts and a weekend crew.',
        ],
      },
    ],
    education: [
      {
        degree: 'MBA, Operations',
        school: 'Georgia State University',
        dates: '2014 — 2016',
      },
      {
        degree: 'BSc, Industrial Engineering',
        school: 'University of Lagos',
        dates: '2007 — 2011',
      },
    ],
    skills: [
      { group: 'Operations', items: 'P&L · Lean · S&OP · Network design' },
      {
        group: 'Commercial',
        items: 'Vendor negotiation · Contract management',
      },
      { group: 'Systems', items: 'SAP · NetSuite · Power BI' },
    ],
    links: [{ label: 'linkedin.com/in/madeyemi', url: 'https://example.com' }],
    certifications: ['APICS CSCP (2019)', 'Lean Six Sigma, Black Belt (2017)'],
    custom: [
      {
        heading: 'Board & advisory',
        entries: [
          {
            title: 'Atlanta Logistics Council',
            detail: 'Advisory member, 2022 — present',
          },
        ],
      },
    ],
  },
  meridian: {
    name: 'Lena Kowalczyk',
    role: 'Data Analyst · Growth',
    contact: 'lena.k@example.com · (206) 555-0119 · Seattle, WA',
    summary:
      'Analyst turning product and marketing data into decisions people act on. Builds the model, then the dashboard the team actually opens.',
    experience: [
      {
        title: 'Senior Data Analyst',
        org: 'Halcyon Retail Group',
        dates: '2022-04 — Present',
        bullets: [
          'Built the churn model behind an 18% cut in voluntary churn in one year.',
          'Rebuilt the analytics layer in dbt; 340 models under test, nightly run 51 → 12 minutes.',
        ],
      },
      {
        title: 'Marketing Analyst',
        org: 'Brightline Media',
        dates: '2019-09 — 2022-03',
        bullets: [
          'Rebuilt attribution; reallocated 30% of spend to paid search at flat CAC.',
          'Ran a 40-experiment programme; documented lift on 9 of them.',
        ],
      },
      {
        title: 'Analyst, Insights',
        org: 'Fernwood Consumer',
        dates: '2018-01 — 2019-08',
        bullets: ['Owned weekly category reporting for six national accounts.'],
      },
    ],
    education: [
      {
        degree: 'BSc, Statistics',
        school: 'University of Washington',
        dates: '2014 — 2018',
      },
    ],
    skills: [
      { group: 'Languages', items: 'SQL · Python · R' },
      { group: 'Stack', items: 'dbt · Snowflake · Looker · Airflow' },
      { group: 'Methods', items: 'Experiment design · Forecasting · Cohorts' },
    ],
    links: [
      { label: 'linkedin.com/in/lkowalczyk', url: 'https://example.com' },
      { label: 'github.com/lkowalczyk', url: 'https://example.com' },
    ],
    certifications: ['dbt Analytics Engineering (2023)'],
    custom: [
      {
        heading: 'Talks',
        entries: [
          {
            title: '“Attribution without the guesswork”',
            detail: 'Seattle Analytics Meetup, 2023',
          },
        ],
      },
    ],
  },
  cobalt: {
    name: 'Tomás Herrera',
    role: 'Mechanical Engineer · Product',
    contact: 't.herrera@example.com · (512) 555-0163 · Austin, TX',
    summary:
      'Mechanical engineer taking consumer hardware from concept to production tooling, with the DFM conversations owned end to end.',
    experience: [
      {
        title: 'Mechanical Engineer II',
        org: 'Kestrel Instruments',
        dates: '2021-07 — Present',
        bullets: [
          'Took two enclosures from concept to production; unit cost down 27%.',
          'Owned tooling reviews with three suppliers across two continents.',
        ],
      },
      {
        title: 'Design Engineer',
        org: 'Ardent Devices',
        dates: '2018-05 — 2021-06',
        bullets: [
          'Owned tolerance analysis across a 40-part assembly; field returns down 34%.',
          'Ran the drop-test programme; passed 1.2m on the first production build.',
        ],
      },
      {
        title: 'Design Engineer, Intern to Associate',
        org: 'Vantage Tooling',
        dates: '2016-06 — 2018-04',
        bullets: ['Detailed fixtures and jigs for a 12-station assembly line.'],
      },
    ],
    education: [
      {
        degree: 'BSc, Mechanical Engineering',
        school: 'UT Austin',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      { group: 'CAD', items: 'SolidWorks · Creo · GD&T' },
      {
        group: 'Manufacturing',
        items: 'DFM · Injection moulding · Sheet metal',
      },
      { group: 'Analysis', items: 'FEA · Tolerance stack-up · Prototyping' },
    ],
    links: [{ label: 'linkedin.com/in/therrera', url: 'https://example.com' }],
    certifications: ['SolidWorks Professional (CSWP), 2020'],
    custom: [
      {
        heading: 'Patents',
        entries: [
          {
            title: 'US 11,482,904 — Enclosure latch assembly',
            detail: 'Co-inventor, granted 2022',
          },
        ],
      },
    ],
  },
  ivy: {
    name: 'Daniel Whitaker',
    role: 'Corporate Attorney',
    contact: 'd.whitaker@example.com · (212) 555-0147 · New York, NY',
    summary:
      'Corporate attorney advising growth companies on financings, M&A and commercial contracts.',
    experience: [
      {
        title: 'Senior Associate',
        org: 'Hale & Morrow LLP',
        dates: '2020-09 — Present',
        bullets: [
          'Led diligence on 12 acquisitions worth $900M combined.',
          "Drafted the firm's SaaS contract playbook.",
        ],
      },
      {
        title: 'Associate',
        org: 'Brennan Carter LLP',
        dates: '2017-09 — 2020-08',
        bullets: ['Closed 30+ venture financings for early-stage clients.'],
      },
      {
        title: 'Law Clerk',
        org: 'NY Court of Appeals',
        dates: '2016-08 — 2017-08',
        bullets: ['Drafted bench memoranda on commercial disputes.'],
      },
    ],
    education: [
      { degree: 'J.D.', school: 'Columbia Law School', dates: '2013 — 2016' },
    ],
    skills: [
      { group: 'Practice', items: 'M&A · Venture financing · Contracts' },
      { group: 'Industries', items: 'SaaS · Fintech · Health' },
      { group: 'Languages', items: 'English · French' },
    ],
    links: [{ label: 'linkedin.com/in/dwhitaker', url: 'https://example.com' }],
    certifications: ['New York Bar (2016)'],
    custom: [
      {
        heading: 'Pro bono',
        entries: [
          { title: 'Small-business legal clinic', detail: '2018 — present' },
        ],
      },
    ],
  },
  classic: {
    name: 'Hannah Brooks',
    role: 'Marketing Manager',
    contact: 'hannah.brooks@example.com · (312) 555-0161 · Chicago, IL',
    summary:
      'Marketing manager growing B2B pipelines through content, lifecycle email and paid search.',
    experience: [
      {
        title: 'Marketing Manager',
        org: 'Fieldstone Software',
        dates: '2021-02 — Present',
        bullets: [
          'Grew marketing-sourced pipeline 64% in two years.',
          'Rebuilt nurture emails; demo requests up 38%.',
        ],
      },
      {
        title: 'Content Lead',
        org: 'Arcwell Media',
        dates: '2018-05 — 2021-01',
        bullets: ['Launched a newsletter that reached 40,000 readers.'],
      },
      {
        title: 'Marketing Coordinator',
        org: 'Lumen Goods',
        dates: '2016-06 — 2018-04',
        bullets: ['Ran paid search on a $30K monthly budget.'],
      },
    ],
    education: [
      {
        degree: 'BA, Communications',
        school: 'University of Illinois',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      { group: 'Channels', items: 'Paid search · Email · Content' },
      { group: 'Tools', items: 'HubSpot · GA4 · Figma' },
      { group: 'Analysis', items: 'Attribution · A/B testing' },
    ],
    links: [{ label: 'hannahbrooks.io', url: 'https://example.com' }],
    certifications: ['Google Ads Certification (2023)'],
    custom: [
      {
        heading: 'Speaking',
        entries: [{ title: 'B2B Marketing Summit', detail: '2024' }],
      },
    ],
  },
  compact: {
    name: 'Kenji Watanabe',
    role: 'Software Engineer',
    contact: 'kenji.w@example.com · (206) 555-0118 · Seattle, WA',
    summary:
      'Backend engineer building reliable APIs and data pipelines for high-traffic products.',
    experience: [
      {
        title: 'Senior Software Engineer',
        org: 'Cascade Health',
        dates: '2021-04 — Present',
        bullets: [
          'Cut API p95 latency from 420ms to 90ms.',
          'Led the move to event-driven billing.',
        ],
      },
      {
        title: 'Software Engineer',
        org: 'Tidepool Apps',
        dates: '2018-07 — 2021-03',
        bullets: ['Built the sync service used by 2M devices.'],
      },
      {
        title: 'Junior Developer',
        org: 'Sound Labs',
        dates: '2016-09 — 2018-06',
        bullets: ['Automated deploys; release time down from 2h to 10m.'],
      },
    ],
    education: [
      {
        degree: 'BS, Computer Science',
        school: 'University of Washington',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      { group: 'Languages', items: 'Go · TypeScript · Python' },
      { group: 'Data', items: 'PostgreSQL · Kafka · Redis' },
      { group: 'Cloud', items: 'AWS · Terraform · Docker' },
    ],
    links: [{ label: 'github.com/kwatanabe', url: 'https://example.com' }],
    certifications: ['AWS Solutions Architect (2022)'],
    custom: [
      {
        heading: 'Open source',
        entries: [{ title: 'Maintainer', detail: 'a Go retry library' }],
      },
    ],
  },
  timeline: {
    name: 'Olivia Carter',
    role: 'Construction Project Manager',
    contact: 'olivia.carter@example.com · (512) 555-0190 · Austin, TX',
    summary:
      'Project manager delivering commercial builds on schedule and under budget.',
    experience: [
      {
        title: 'Senior Project Manager',
        org: 'Ridgeline Builders',
        dates: '2020-01 — Present',
        bullets: [
          'Delivered a $48M office campus two weeks early.',
          'Cut change orders 22% with earlier design reviews.',
        ],
      },
      {
        title: 'Project Manager',
        org: 'Stonebridge Construction',
        dates: '2016-06 — 2019-12',
        bullets: ['Managed 9 retail fit-outs across three states.'],
      },
      {
        title: 'Project Engineer',
        org: 'Harper & Lowe',
        dates: '2014-06 — 2016-05',
        bullets: ['Coordinated RFIs and submittals for a hospital wing.'],
      },
    ],
    education: [
      {
        degree: 'BS, Construction Management',
        school: 'Texas A&M University',
        dates: '2010 — 2014',
      },
    ],
    skills: [
      { group: 'Delivery', items: 'Scheduling · Budgeting · Risk' },
      { group: 'Tools', items: 'Procore · MS Project · Bluebeam' },
      { group: 'Safety', items: 'OSHA 30 · Site audits' },
    ],
    links: [{ label: 'linkedin.com/in/ocarter', url: 'https://example.com' }],
    certifications: ['PMP (2019)'],
    custom: [
      {
        heading: 'Volunteering',
        entries: [{ title: 'Habitat for Humanity build lead', detail: '' }],
      },
    ],
  },
  modern: {
    name: 'Ethan Park',
    role: 'Account Executive',
    contact: 'ethan.park@example.com · (415) 555-0126 · San Francisco, CA',
    summary:
      'Account executive closing mid-market deals with a consultative, data-led approach.',
    experience: [
      {
        title: 'Senior Account Executive',
        org: 'Brightpath Analytics',
        dates: '2021-03 — Present',
        bullets: [
          'Closed $3.2M in new ARR, 128% of quota.',
          'Shortened the sales cycle from 74 to 51 days.',
        ],
      },
      {
        title: 'Account Executive',
        org: 'Nimbus CRM',
        dates: '2018-08 — 2021-02',
        bullets: ['Won 42 new logos in two years.'],
      },
      {
        title: 'Sales Development Rep',
        org: 'Quarry Tools',
        dates: '2016-07 — 2018-07',
        bullets: ['Booked 300+ qualified meetings.'],
      },
    ],
    education: [
      { degree: 'BA, Economics', school: 'UC Davis', dates: '2012 — 2016' },
    ],
    skills: [
      { group: 'Sales', items: 'MEDDICC · Negotiation · Forecasting' },
      { group: 'Tools', items: 'Salesforce · Gong · Outreach' },
      { group: 'Markets', items: 'Mid-market · SaaS' },
    ],
    links: [{ label: 'linkedin.com/in/ethanpark', url: 'https://example.com' }],
    certifications: ['MEDDICC Certified (2022)'],
    custom: [
      {
        heading: 'Awards',
        entries: [{ title: "President's Club", detail: '2022 and 2023' }],
      },
    ],
  },
  stylish: {
    name: 'Leah Kim',
    role: 'UX Designer',
    contact: 'leah.kim@example.com · (646) 555-0133 · Brooklyn, NY',
    summary:
      'UX designer turning research into simple, accessible product flows.',
    experience: [
      {
        title: 'Senior UX Designer',
        org: 'Parcel & Co',
        dates: '2021-05 — Present',
        bullets: [
          'Redesigned checkout; completion up from 61% to 74%.',
          'Built an accessible component library.',
        ],
      },
      {
        title: 'UX Designer',
        org: 'Bloom Health',
        dates: '2018-09 — 2021-04',
        bullets: ['Ran 60 usability sessions for a patient app.'],
      },
      {
        title: 'UI Designer',
        org: 'Kite Studio',
        dates: '2016-06 — 2018-08',
        bullets: ['Designed apps for 12 clients.'],
      },
    ],
    education: [
      {
        degree: 'BFA, Interaction Design',
        school: 'Parsons School of Design',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      { group: 'Design', items: 'Figma, Prototyping, Design systems' },
      { group: 'Research', items: 'Interviews, Usability testing' },
      { group: 'Access', items: 'WCAG, Screen readers' },
    ],
    links: [{ label: 'leahkim.design', url: 'https://example.com' }],
    certifications: ['NN/g UX Certification (2022)'],
    custom: [
      {
        heading: 'Mentoring',
        entries: [{ title: 'ADPList mentor', detail: '2021 — present' }],
      },
    ],
  },
  creative: {
    name: 'Noah Bennett',
    role: 'Brand Designer',
    contact: 'noah.bennett@example.com · (503) 555-0172 · Portland, OR',
    summary:
      'Brand designer building identities that stay consistent from logo to launch.',
    experience: [
      {
        title: 'Senior Brand Designer',
        org: 'Evergreen Outdoor',
        dates: '2020-10 — Present',
        bullets: [
          'Led a rebrand rolled out to 140 stores.',
          'Wrote brand guidelines for 3 sub-brands.',
        ],
      },
      {
        title: 'Graphic Designer',
        org: 'Northside Agency',
        dates: '2017-06 — 2020-09',
        bullets: ['Designed campaigns for 20+ consumer brands.'],
      },
      {
        title: 'Junior Designer',
        org: 'Paper Tiger Press',
        dates: '2015-07 — 2017-05',
        bullets: ['Laid out 40 books and catalogs.'],
      },
    ],
    education: [
      {
        degree: 'BFA, Graphic Design',
        school: 'Pacific Northwest College of Art',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      { group: 'Brand', items: 'Identity, Typography, Packaging' },
      { group: 'Tools', items: 'Illustrator, InDesign, Figma' },
      { group: 'Motion', items: 'After Effects, Lottie' },
    ],
    links: [{ label: 'noahbennett.studio', url: 'https://example.com' }],
    certifications: ['Adobe Certified Professional (2021)'],
    custom: [
      {
        heading: 'Awards',
        entries: [{ title: 'Communication Arts', detail: '2023' }],
      },
    ],
  },
  contemporary: {
    name: 'Grace Okafor',
    role: 'HR Business Partner',
    contact: 'grace.okafor@example.com · (617) 555-0158 · Boston, MA',
    summary:
      'HR business partner helping engineering and sales leaders hire, grow and keep people.',
    experience: [
      {
        title: 'HR Business Partner',
        org: 'Lighthouse Robotics',
        dates: '2021-01 — Present',
        bullets: [
          'Cut first-year attrition from 24% to 13%.',
          'Designed the career ladder for 180 engineers.',
        ],
      },
      {
        title: 'HR Generalist',
        org: 'Beacon Financial',
        dates: '2018-03 — 2020-12',
        bullets: ['Ran onboarding for 250 hires a year.'],
      },
      {
        title: 'Recruiting Coordinator',
        org: 'Harbor Staffing',
        dates: '2016-06 — 2018-02',
        bullets: ['Scheduled 1,500+ interviews.'],
      },
    ],
    education: [
      {
        degree: 'BA, Psychology',
        school: 'Boston University',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      { group: 'People', items: 'Performance · Compensation · ER' },
      { group: 'Talent', items: 'Workforce planning · Hiring' },
      { group: 'Systems', items: 'Workday · Lattice · Greenhouse' },
    ],
    links: [
      { label: 'linkedin.com/in/graceokafor', url: 'https://example.com' },
    ],
    certifications: ['SHRM-CP (2020)'],
    custom: [
      {
        heading: 'Community',
        entries: [{ title: 'Women in HR Boston', detail: 'organiser' }],
      },
    ],
  },
  'double-column': {
    name: 'Rachel Moore',
    role: 'High School Science Teacher',
    contact: 'rachel.moore@example.com · (303) 555-0145 · Denver, CO',
    summary:
      'Science teacher who makes chemistry hands-on and helps every student pass.',
    experience: [
      {
        title: 'Science Teacher',
        org: 'Lincoln High School',
        dates: '2019-08 — Present',
        bullets: [
          'Raised the AP Chemistry pass rate from 58% to 81%.',
          'Started a robotics club of 35 students.',
        ],
      },
      {
        title: 'Science Teacher',
        org: 'Aurora Middle School',
        dates: '2016-08 — 2019-06',
        bullets: ['Built a lab curriculum adopted district-wide.'],
      },
      {
        title: 'Student Teacher',
        org: 'Denver Public Schools',
        dates: '2015-08 — 2016-05',
        bullets: ['Taught 5 biology sections.'],
      },
    ],
    education: [
      {
        degree: 'MA, Education',
        school: 'University of Colorado',
        dates: '2014 — 2016',
      },
    ],
    skills: [
      { group: 'Teaching', items: 'Chemistry · Biology · AP' },
      { group: 'Classroom', items: 'Differentiation · Assessment' },
      { group: 'Tools', items: 'Google Classroom · PhET' },
    ],
    links: [{ label: 'linkedin.com/in/rmoore', url: 'https://example.com' }],
    certifications: ['Colorado Teaching License (2016)'],
    custom: [
      {
        heading: 'Awards',
        entries: [{ title: 'District Teacher of the Year', detail: '2023' }],
      },
    ],
  },
  'double-column-logos': {
    name: 'Samuel Ortiz',
    role: 'Clinical Pharmacist',
    contact: 'samuel.ortiz@example.com · (602) 555-0187 · Phoenix, AZ',
    summary:
      'Clinical pharmacist improving medication safety across inpatient units.',
    experience: [
      {
        title: 'Clinical Pharmacist',
        org: 'Desert Valley Hospital',
        dates: '2020-07 — Present',
        bullets: [
          'Cut adverse drug events 30% with a new review protocol.',
          'Led antibiotic stewardship for 3 units.',
        ],
      },
      {
        title: 'Staff Pharmacist',
        org: 'Canyon Health',
        dates: '2017-07 — 2020-06',
        bullets: ['Verified 400+ orders per shift.'],
      },
      {
        title: 'Pharmacy Resident',
        org: 'Mesa Medical Center',
        dates: '2016-07 — 2017-06',
        bullets: ['Rotated through ICU, oncology and ED.'],
      },
    ],
    education: [
      {
        degree: 'PharmD',
        school: 'University of Arizona',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      { group: 'Clinical', items: 'Stewardship, Dosing, Anticoagulation' },
      { group: 'Safety', items: 'Med reconciliation, Audits' },
      { group: 'Systems', items: 'Epic, Pyxis' },
    ],
    links: [{ label: 'linkedin.com/in/sortiz', url: 'https://example.com' }],
    certifications: ['BCPS (2019)'],
    custom: [
      {
        heading: 'Teaching',
        entries: [{ title: 'Preceptor for 20 students', detail: '' }],
      },
    ],
  },
  elegant: {
    name: 'Charlotte Hayes',
    role: 'Financial Analyst',
    contact: 'charlotte.hayes@example.com · (704) 555-0112 · Charlotte, NC',
    summary:
      'Financial analyst building forecasts and models that leadership plans on.',
    experience: [
      {
        title: 'Senior Financial Analyst',
        org: 'Keystone Bank',
        dates: '2021-06 — Present',
        bullets: [
          'Built the 3-year model behind a $120M investment.',
          'Cut monthly reporting from 8 days to 3.',
        ],
      },
      {
        title: 'Financial Analyst',
        org: 'Piedmont Energy',
        dates: '2018-07 — 2021-05',
        bullets: ['Forecast capex for 14 projects within 4%.'],
      },
      {
        title: 'FP&A Intern',
        org: 'Carolina Retail',
        dates: '2017-06 — 2017-08',
        bullets: ['Automated weekly sales reports.'],
      },
    ],
    education: [
      {
        degree: 'BS, Finance',
        school: 'UNC Chapel Hill',
        dates: '2014 — 2018',
      },
    ],
    skills: [
      { group: 'Finance', items: 'FP&A · Modeling · Valuation' },
      { group: 'Tools', items: 'Excel · SQL · Tableau' },
      { group: 'Reporting', items: 'Board decks · Variance' },
    ],
    links: [{ label: 'linkedin.com/in/chayes', url: 'https://example.com' }],
    certifications: ['CFA Level II (2022)'],
    custom: [
      {
        heading: 'Leadership',
        entries: [{ title: 'Women in Finance', detail: 'mentor' }],
      },
    ],
  },
  'elegant-logos': {
    name: 'Aisha Rahman',
    role: 'Customer Success Manager',
    contact: 'aisha.rahman@example.com · (470) 555-0164 · Atlanta, GA',
    summary:
      'Customer success manager who turns onboarding into renewals and expansion.',
    experience: [
      {
        title: 'Customer Success Manager',
        org: 'Orbit HR',
        dates: '2021-02 — Present',
        bullets: [
          'Held gross retention at 96% across 70 accounts.',
          'Grew expansion revenue 41% year over year.',
        ],
      },
      {
        title: 'Onboarding Specialist',
        org: 'Crescent Pay',
        dates: '2018-05 — 2021-01',
        bullets: ['Cut time to first value from 30 days to 12.'],
      },
      {
        title: 'Support Specialist',
        org: 'Maple Desk',
        dates: '2016-08 — 2018-04',
        bullets: ['Kept CSAT above 95%.'],
      },
    ],
    education: [
      {
        degree: 'BBA, Marketing',
        school: 'Georgia State University',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      { group: 'Success', items: 'Onboarding · Renewals · QBRs' },
      { group: 'Tools', items: 'Gainsight · Zendesk · Salesforce' },
      { group: 'Data', items: 'Health scores · SQL' },
    ],
    links: [
      { label: 'linkedin.com/in/aisharahman', url: 'https://example.com' },
    ],
    certifications: ['Certified CSM, SuccessCOACHING (2021)'],
    custom: [
      {
        heading: 'Community',
        entries: [{ title: 'CS Atlanta meetup', detail: 'co-host' }],
      },
    ],
  },
  polished: {
    name: 'Luca Romano',
    role: 'Executive Chef',
    contact: 'luca.romano@example.com · (305) 555-0129 · Miami, FL',
    summary:
      'Executive chef running seasonal kitchens with tight food costs and happy teams.',
    experience: [
      {
        title: 'Executive Chef',
        org: 'Marea Kitchen',
        dates: '2020-04 — Present',
        bullets: [
          'Cut food cost from 34% to 28% of sales.',
          'Led a team of 22 through two menu launches a year.',
        ],
      },
      {
        title: 'Sous Chef',
        org: 'The Grove',
        dates: '2017-03 — 2020-03',
        bullets: ['Ran service for 300 covers a night.'],
      },
      {
        title: 'Line Cook',
        org: 'Osteria Blu',
        dates: '2014-06 — 2017-02',
        bullets: ['Worked every station.'],
      },
    ],
    education: [
      {
        degree: 'Culinary Arts Diploma',
        school: 'Culinary Institute of America',
        dates: '2012 — 2014',
      },
    ],
    skills: [
      { group: 'Kitchen', items: 'Menu design · Costing · Butchery' },
      { group: 'Leadership', items: 'Hiring · Training · Scheduling' },
      { group: 'Safety', items: 'HACCP · ServSafe' },
    ],
    links: [{ label: 'marea.example.com', url: 'https://example.com' }],
    certifications: ['ServSafe Manager (2023)'],
    custom: [
      {
        heading: 'Press',
        entries: [
          { title: 'Miami New Times', detail: 'Best New Restaurant 2022' },
        ],
      },
    ],
  },
};
