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
  ledger: {
    name: 'Jonathan Reyes',
    role: 'Investment Banking Associate',
    contact: 'j.reyes@example.com · (212) 555-0193 · New York, NY',
    summary:
      'Associate in mid-market M&A with eleven closed deals across industrials and business services. Builds the models and runs diligence end to end.',
    experience: [
      {
        title: 'Associate, M&A',
        org: 'Halden Partners · New York, NY',
        dates: '2022-07 — Present',
        bullets: [
          'Ran the model and diligence on six closed sell-side deals worth $1.4B in total.',
          'Rebuilt the firm’s LBO template; first-draft turnaround down from four days to two.',
        ],
      },
      {
        title: 'Analyst, Industrials',
        org: 'Marlowe & Pierce · Boston, MA',
        dates: '2020-07 — 2022-06',
        bullets: ['Built valuation and merger models for 14 live mandates.'],
      },
      {
        title: 'Summer Analyst',
        org: 'Granite Capital · Boston, MA',
        dates: '2019-06 — 2019-08',
        bullets: ['Screened 200 targets for a roll-up thesis.'],
      },
    ],
    education: [
      {
        degree: 'BS, Finance',
        school: 'Boston College',
        dates: '2016 — 2020',
      },
    ],
    skills: [
      {
        group: 'Modelling',
        items: 'LBO · DCF · Merger models',
      },
      {
        group: 'Tools',
        items: 'Excel · Capital IQ · PitchBook',
      },
      {
        group: 'Deals',
        items: 'Diligence · CIMs · Buyer outreach',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/jreyes',
        url: 'https://example.com',
      },
    ],
    certifications: ['CFA Level II Candidate'],
    custom: [
      {
        heading: 'Deals',
        entries: [
          {
            title: 'Project Atlas',
            detail: '$420M sale of a packaging group',
          },
        ],
      },
    ],
  },
  terminal: {
    name: 'Arjun Mehta',
    role: 'Site Reliability Engineer',
    contact: 'arjun.mehta@example.com · (206) 555-0137 · Seattle, WA',
    summary:
      'SRE keeping payment services at four nines. Writes the runbooks, owns on-call health and turns incidents into fixes that stay fixed.',
    experience: [
      {
        title: 'Senior SRE',
        org: 'Tallyhook · Seattle, WA',
        dates: '2021-05 — Present',
        bullets: [
          'Took checkout availability from 99.92% to 99.99% over four quarters.',
          'Cut pages per on-call week from 31 to 6 by retiring noisy alerts.',
        ],
        tech: 'Kubernetes · Terraform · Go · Prometheus',
      },
      {
        title: 'Platform Engineer',
        org: 'Brightlane · Portland, OR',
        dates: '2018-09 — 2021-04',
        bullets: ['Moved 140 services onto one deploy pipeline.'],
        tech: 'AWS · ArgoCD · Python',
      },
      {
        title: 'Systems Administrator',
        org: 'Cedar Labs · Portland, OR',
        dates: '2016-06 — 2018-08',
        bullets: ['Automated server builds with Ansible.'],
        tech: 'Linux · Ansible · Bash',
      },
    ],
    education: [
      {
        degree: 'BS, Computer Science',
        school: 'Oregon State University',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      {
        group: 'Infrastructure',
        items: 'Kubernetes · Terraform · AWS',
      },
      {
        group: 'Observability',
        items: 'Prometheus · Grafana · OpenTelemetry',
      },
      {
        group: 'Languages',
        items: 'Go · Python · Bash',
      },
    ],
    links: [
      {
        label: 'github.com/arjunmehta',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Kubernetes Administrator (2023)'],
    custom: [
      {
        heading: 'Talks',
        entries: [
          {
            title: 'SREcon Americas',
            detail: 'Retiring the alert nobody reads, 2024',
          },
        ],
      },
    ],
  },
  poster: {
    name: 'Maya Lindqvist',
    role: 'Senior Copywriter',
    contact: 'maya.lindqvist@example.com · (323) 555-0164 · Los Angeles, CA',
    summary:
      'Copywriter for consumer brands who lives between the headline and the data. Campaigns that read well and move the numbers.',
    experience: [
      {
        title: 'Senior Copywriter',
        org: 'Bright Fable Studio · Los Angeles, CA',
        dates: '2021-02 — Present',
        bullets: [
          'Wrote the relaunch campaign for a juice brand; trial up 38% in the first quarter.',
          'Lead writer on three national TV spots and their social cut-downs.',
        ],
      },
      {
        title: 'Copywriter',
        org: 'Northpaw Agency · San Diego, CA',
        dates: '2018-04 — 2021-01',
        bullets: ['Wrote web and email for 12 retail clients.'],
      },
      {
        title: 'Junior Copywriter',
        org: 'Saltbox Creative · San Diego, CA',
        dates: '2016-07 — 2018-03',
        bullets: ['Named two product lines still on shelves.'],
      },
    ],
    education: [
      {
        degree: 'BA, English',
        school: 'UC San Diego',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      {
        group: 'Writing',
        items: 'Headlines · Scripts · Naming',
      },
      {
        group: 'Channels',
        items: 'TV · Social · Email',
      },
      {
        group: 'Tools',
        items: 'Figma · Notion · Google Ads',
      },
    ],
    links: [
      {
        label: 'mayalindqvist.example.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Google Ads Search Certification (2023)'],
    custom: [
      {
        heading: 'Awards',
        entries: [
          {
            title: 'One Show',
            detail: 'Merit, Integrated Campaign 2023',
          },
        ],
      },
    ],
  },
  tiles: {
    name: 'Ines Duarte',
    role: 'Product Manager',
    contact: 'ines.duarte@example.com · (415) 555-0118 · San Francisco, CA',
    summary:
      'Product manager for B2B workflow tools. Turns customer interviews into roadmaps engineers believe in and ships in small, measured steps.',
    experience: [
      {
        title: 'Senior Product Manager',
        org: 'Fieldnote · San Francisco, CA',
        dates: '2021-08 — Present',
        bullets: [
          'Launched approvals; 41% of paying teams adopted it within two months.',
          'Ran 60 customer interviews a quarter and set up the team’s research repository.',
        ],
        tech: 'Amplitude · Jira · Figma',
      },
      {
        title: 'Product Manager',
        org: 'Quillstack · Oakland, CA',
        dates: '2019-03 — 2021-07',
        bullets: ['Rebuilt onboarding; activation up from 22% to 35%.'],
        tech: 'Mixpanel · Linear',
      },
      {
        title: 'Business Analyst',
        org: 'Arcway Consulting · San Jose, CA',
        dates: '2017-06 — 2019-02',
        bullets: ['Mapped processes for four SaaS clients.'],
        tech: 'SQL · Excel',
      },
    ],
    education: [
      {
        degree: 'BS, Industrial Engineering',
        school: 'UC Berkeley',
        dates: '2013 — 2017',
      },
    ],
    skills: [
      {
        group: 'Product',
        items: 'Roadmaps · Discovery · Pricing',
      },
      {
        group: 'Data',
        items: 'SQL · Amplitude · A/B testing',
      },
      {
        group: 'Delivery',
        items: 'Scrum · Specs · Launch plans',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/inesduarte',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Scrum Product Owner (2022)'],
    custom: [
      {
        heading: 'Achievements',
        entries: [
          {
            title: 'Approvals launch',
            detail: '41% adoption in eight weeks',
          },
        ],
      },
    ],
  },
  regent: {
    name: 'Eleanor Whitfield',
    role: 'Executive Assistant to the CEO',
    contact: 'e.whitfield@example.com · (617) 555-0152 · Boston, MA',
    summary:
      'Executive assistant to chief executives for twelve years. Runs calendars across time zones, board logistics and the details nobody else sees.',
    experience: [
      {
        title: 'Executive Assistant to the CEO',
        org: 'Ashby Holdings · Boston, MA',
        dates: '2019-01 — Present',
        bullets: [
          'Run the CEO’s calendar, travel and four board meetings a year.',
          'Rebuilt the board-pack process; papers out a week earlier every quarter.',
        ],
      },
      {
        title: 'Executive Assistant',
        org: 'Lowell & Grant LLP · Boston, MA',
        dates: '2015-03 — 2018-12',
        bullets: ['Supported two managing partners and their teams.'],
      },
      {
        title: 'Office Coordinator',
        org: 'Harbor Trust · Providence, RI',
        dates: '2012-06 — 2015-02',
        bullets: ['Ran the office for a staff of 40.'],
      },
    ],
    education: [
      {
        degree: 'BA, Communication',
        school: 'Boston University',
        dates: '2008 — 2012',
      },
    ],
    skills: [
      {
        group: 'Coordination',
        items: 'Calendars · Travel · Events',
      },
      {
        group: 'Governance',
        items: 'Board packs · Minutes',
      },
      {
        group: 'Tools',
        items: 'Outlook · Concur · DocuSign',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/ewhitfield',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Administrative Professional (2021)'],
    custom: [
      {
        heading: 'Languages',
        entries: [
          {
            title: 'French',
            detail: 'Professional working proficiency',
          },
        ],
      },
    ],
  },
  gazette: {
    name: 'Thomas Calloway',
    role: 'Investigative Reporter',
    contact: 't.calloway@example.com · (215) 555-0181 · Philadelphia, PA',
    summary:
      'Reporter covering city hall and public money. Reads the budget so readers don’t have to, and follows the records until the story holds.',
    experience: [
      {
        title: 'Investigative Reporter',
        org: 'The Delaware Ledger · Philadelphia, PA',
        dates: '2019-09 — Present',
        bullets: [
          'Broke a contracts series that led to a city audit and two resignations.',
          'Built the paper’s public-records request tracker, now used by the newsroom.',
        ],
      },
      {
        title: 'Metro Reporter',
        org: 'Trenton Evening Post · Trenton, NJ',
        dates: '2016-05 — 2019-08',
        bullets: [
          'Covered schools and county government, five stories a week.',
        ],
      },
      {
        title: 'Reporting Fellow',
        org: 'Newsroom Collective · New York, NY',
        dates: '2015-06 — 2016-04',
        bullets: ['Fact-checked long-form features.'],
      },
    ],
    education: [
      {
        degree: 'MS, Journalism',
        school: 'Columbia University',
        dates: '2014 — 2015',
      },
    ],
    skills: [
      {
        group: 'Reporting',
        items: 'Records requests · Interviews · Data',
      },
      {
        group: 'Data',
        items: 'Excel · SQL · Datawrapper',
      },
      {
        group: 'Writing',
        items: 'Long-form · Explainers · Editing',
      },
    ],
    links: [
      {
        label: 'tcalloway.example.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['IRE Data Journalism Bootcamp (2020)'],
    custom: [
      {
        heading: 'Awards',
        entries: [
          {
            title: 'Keystone Press Award',
            detail: 'Investigative Reporting, 2023',
          },
        ],
      },
    ],
  },
  sandstone: {
    name: 'Clara Benton',
    role: 'Early Childhood Educator',
    contact: 'clara.benton@example.com · (512) 555-0126 · Austin, TX',
    summary:
      'Lead teacher for pre-K classrooms of eighteen. Play-based learning, careful observation, and families who know what their child did today.',
    experience: [
      {
        title: 'Lead Pre-K Teacher',
        org: 'Little Oaks School · Austin, TX',
        dates: '2020-08 — Present',
        bullets: [
          'Lead a class of 18 and two aides; kindergarten-readiness scores up 19%.',
          'Started a family portfolio app now used by every classroom in the school.',
        ],
      },
      {
        title: 'Assistant Teacher',
        org: 'Sunfield Early Learning · Austin, TX',
        dates: '2017-08 — 2020-07',
        bullets: ['Planned the daily literacy circle for three-year-olds.'],
      },
      {
        title: 'Camp Counselor',
        org: 'Riverside Day Camp · San Marcos, TX',
        dates: '2015-06 — 2017-08',
        bullets: ['Ran outdoor programmes for 30 children.'],
      },
    ],
    education: [
      {
        degree: 'BS, Early Childhood Education',
        school: 'Texas State University',
        dates: '2013 — 2017',
      },
    ],
    skills: [
      {
        group: 'Teaching',
        items: 'Play-based learning · Literacy · Assessment',
      },
      {
        group: 'Care',
        items: 'Inclusion · Behaviour support',
      },
      {
        group: 'Families',
        items: 'Conferences · Portfolios',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/clarabenton',
        url: 'https://example.com',
      },
    ],
    certifications: ['CPR and First Aid (2024)'],
    custom: [
      {
        heading: 'Volunteering',
        entries: [
          {
            title: 'Austin Reads',
            detail: 'Saturday story hour, since 2019',
          },
        ],
      },
    ],
  },
  clinic: {
    name: 'Marcus Delgado',
    role: 'Physical Therapist',
    contact: 'm.delgado@example.com · (602) 555-0145 · Phoenix, AZ',
    summary:
      'Physical therapist in outpatient orthopaedics and sports recovery. Plans that patients follow, measured visit by visit.',
    experience: [
      {
        title: 'Senior Physical Therapist',
        org: 'Desert Motion Clinic · Phoenix, AZ',
        dates: '2020-02 — Present',
        bullets: [
          'Carry a caseload of 60 patients a week with a 94% plan-completion rate.',
          'Started the post-ACL return-to-sport programme now run at three sites.',
        ],
      },
      {
        title: 'Physical Therapist',
        org: 'Valley Orthopedics · Mesa, AZ',
        dates: '2017-06 — 2020-01',
        bullets: ['Treated post-surgical knee and shoulder patients.'],
      },
      {
        title: 'PT Resident',
        org: 'St. Ignatius Hospital · Tucson, AZ',
        dates: '2016-07 — 2017-05',
        bullets: ['Rotated through inpatient and neuro rehab.'],
      },
    ],
    education: [
      {
        degree: 'Doctor of Physical Therapy',
        school: 'University of Arizona',
        dates: '2013 — 2016',
      },
    ],
    skills: [
      {
        group: 'Clinical',
        items: 'Manual therapy · Gait analysis · Dry needling',
      },
      {
        group: 'Systems',
        items: 'WebPT · Epic',
      },
      {
        group: 'Care',
        items: 'Patient education · Home programmes',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/marcusdelgado',
        url: 'https://example.com',
      },
    ],
    certifications: ['Orthopaedic Clinical Specialist (OCS)', 'BLS (2024)'],
    custom: [
      {
        heading: 'Teaching',
        entries: [
          {
            title: 'Clinical instructor',
            detail: 'Eight DPT students since 2021',
          },
        ],
      },
    ],
  },
  'index-grid': {
    name: 'Sofia Brandt',
    role: 'Architect',
    contact: 'sofia.brandt@example.com · (312) 555-0170 · Chicago, IL',
    summary:
      'Licensed architect for civic and education buildings. Brings projects from concept to handover on budget, with the drawings to prove it.',
    experience: [
      {
        title: 'Project Architect',
        org: 'Hale Moss Architects · Chicago, IL',
        dates: '2020-03 — Present',
        bullets: [
          'Led a $38M library from schematic design to opening, on budget.',
          'Ran coordination for a 12-firm consultant team in Revit.',
        ],
      },
      {
        title: 'Architect',
        org: 'Studio Verso · Milwaukee, WI',
        dates: '2016-09 — 2020-02',
        bullets: ['Designed three K–8 school additions.'],
      },
      {
        title: 'Architectural Designer',
        org: 'Lattice Works · Minneapolis, MN',
        dates: '2014-07 — 2016-08',
        bullets: ['Drew construction documents for housing.'],
      },
    ],
    education: [
      {
        degree: 'M.Arch',
        school: 'University of Michigan',
        dates: '2012 — 2014',
      },
    ],
    skills: [
      {
        group: 'Design',
        items: 'Schematic design · Detailing · Codes',
      },
      {
        group: 'Software',
        items: 'Revit · Rhino · AutoCAD',
      },
      {
        group: 'Delivery',
        items: 'CA · Specifications · Budgets',
      },
    ],
    links: [
      {
        label: 'sofiabrandt.example.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Licensed Architect, Illinois', 'LEED AP BD+C'],
    custom: [
      {
        heading: 'Projects',
        entries: [
          {
            title: 'Northside Library',
            detail: 'Civic, 62,000 sq ft, 2023',
          },
        ],
      },
    ],
  },
  facet: {
    name: 'Derek Holloway',
    role: 'Business Development Manager',
    contact: 'd.holloway@example.com · (469) 555-0109 · Dallas, TX',
    summary:
      'Business development manager opening new logistics accounts. Builds pipeline from cold and closes it, quarter after quarter.',
    experience: [
      {
        title: 'Business Development Manager',
        org: 'Freightwell · Dallas, TX',
        dates: '2021-01 — Present',
        bullets: [
          'Opened 23 new enterprise accounts worth $6.8M a year.',
          'Hit 128% of quota in 2023 and 117% in 2024.',
        ],
      },
      {
        title: 'Account Manager',
        org: 'Routeline · Houston, TX',
        dates: '2017-08 — 2020-12',
        bullets: ['Grew a book of 40 accounts by 31%.'],
      },
      {
        title: 'Sales Development Rep',
        org: 'Cargo North · Houston, TX',
        dates: '2015-06 — 2017-07',
        bullets: ['Booked 25 qualified meetings a month.'],
      },
    ],
    education: [
      {
        degree: 'BBA, Marketing',
        school: 'Texas A&M University',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Sales',
        items: 'Prospecting · Negotiation · Forecasting',
      },
      {
        group: 'Tools',
        items: 'Salesforce · Outreach · Gong',
      },
      {
        group: 'Markets',
        items: 'Logistics · Retail · Manufacturing',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/derekholloway',
        url: 'https://example.com',
      },
    ],
    certifications: ['Challenger Sales Certified (2022)'],
    custom: [
      {
        heading: 'Key achievements',
        entries: [
          {
            title: 'President’s Club',
            detail: '2023 and 2024',
          },
          {
            title: 'Largest deal',
            detail: '$1.9M a year, 2024',
          },
        ],
      },
    ],
  },
  nord: {
    name: 'Elin Sørensen',
    role: 'Data Scientist',
    contact: 'elin.sorensen@example.com · (720) 555-0133 · Denver, CO',
    summary:
      'Data scientist building forecasting and pricing models for marketplaces. Models that ship, measured against the decision they change.',
    experience: [
      {
        title: 'Senior Data Scientist',
        org: 'Stayhaven · Denver, CO',
        dates: '2021-04 — Present',
        bullets: [
          'Built the nightly pricing model; host revenue up 7% in a controlled test.',
          'Set up the team’s experiment review, now required for every launch.',
        ],
        tech: 'Python · dbt · BigQuery',
      },
      {
        title: 'Data Scientist',
        org: 'Parcelo · Boulder, CO',
        dates: '2018-07 — 2021-03',
        bullets: ['Forecast demand by region; stockouts down 18%.'],
        tech: 'Python · Airflow',
      },
      {
        title: 'Data Analyst',
        org: 'Summit Retail · Denver, CO',
        dates: '2016-06 — 2018-06',
        bullets: ['Built weekly sales reporting for 90 stores.'],
        tech: 'SQL · Tableau',
      },
    ],
    education: [
      {
        degree: 'MS, Statistics',
        school: 'University of Colorado',
        dates: '2014 — 2016',
      },
    ],
    skills: [
      {
        group: 'Modelling',
        items: 'Forecasting · Pricing · Causal inference',
      },
      {
        group: 'Stack',
        items: 'Python · SQL · dbt',
      },
      {
        group: 'Platforms',
        items: 'BigQuery · Airflow · Looker',
      },
    ],
    links: [
      {
        label: 'github.com/elinsorensen',
        url: 'https://example.com',
      },
    ],
    certifications: ['Google Professional Data Engineer (2023)'],
    custom: [
      {
        heading: 'Writing',
        entries: [
          {
            title: 'Stayhaven tech blog',
            detail: 'Pricing without a crystal ball, 2024',
          },
        ],
      },
    ],
  },
  atelier: {
    name: 'Vivienne Laurent',
    role: 'Interior Designer',
    contact: 'v.laurent@example.com · (646) 555-0177 · New York, NY',
    summary:
      'Interior designer for boutique hotels and private homes. Rooms with a point of view, delivered on time and to the last swatch.',
    experience: [
      {
        title: 'Senior Interior Designer',
        org: 'Maison Ardent · New York, NY',
        dates: '2020-05 — Present',
        bullets: [
          'Led interiors for a 64-room boutique hotel, opened on schedule.',
          'Built the studio’s sourcing library of 1,200 vetted makers.',
        ],
      },
      {
        title: 'Interior Designer',
        org: 'Atelier Rue · Brooklyn, NY',
        dates: '2017-02 — 2020-04',
        bullets: ['Designed 18 private residences from brief to install.'],
      },
      {
        title: 'Design Assistant',
        org: 'Linden Interiors · Hudson, NY',
        dates: '2015-06 — 2017-01',
        bullets: ['Drew plans and ran samples.'],
      },
    ],
    education: [
      {
        degree: 'BFA, Interior Design',
        school: 'Parsons School of Design',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Design',
        items: 'Space planning · FF&E · Lighting',
      },
      {
        group: 'Software',
        items: 'AutoCAD · SketchUp · Enscape',
      },
      {
        group: 'Craft',
        items: 'Sourcing · Textiles · Styling',
      },
    ],
    links: [
      {
        label: 'viviennelaurent.example.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['NCIDQ Certified'],
    custom: [
      {
        heading: 'Press',
        entries: [
          {
            title: 'Elle Decor',
            detail: 'Hotel of the year shortlist, 2024',
          },
        ],
      },
    ],
  },
  blueprint: {
    name: 'Kevin Okonjo',
    role: 'Civil Engineer',
    contact: 'kevin.okonjo@example.com · (713) 555-0158 · Houston, TX',
    summary:
      'Licensed civil engineer delivering roadway and drainage projects for public clients. Designs that pass review the first time and build to budget.',
    experience: [
      {
        title: 'Project Engineer',
        org: 'Gulfline Engineering · Houston, TX',
        dates: '2020-01 — Present',
        bullets: [
          'Delivered a $24M drainage upgrade protecting 3,000 homes, under budget.',
          'Cut plan-review comments by 40% with a shared QA checklist.',
        ],
        tech: 'Civil 3D · HEC-RAS · Bluebeam',
      },
      {
        title: 'Civil Engineer',
        org: 'Brazos Design Group · Austin, TX',
        dates: '2016-08 — 2019-12',
        bullets: ['Designed six arterial road widenings.'],
        tech: 'MicroStation · OpenRoads',
      },
      {
        title: 'Engineer in Training',
        org: 'City of Austin · Austin, TX',
        dates: '2014-06 — 2016-07',
        bullets: ['Inspected utility work on 30 sites.'],
        tech: 'AutoCAD · GIS',
      },
    ],
    education: [
      {
        degree: 'BS, Civil Engineering',
        school: 'Texas A&M University',
        dates: '2010 — 2014',
      },
    ],
    skills: [
      {
        group: 'Design',
        items: 'Roadway · Drainage · Grading',
      },
      {
        group: 'Software',
        items: 'Civil 3D · HEC-RAS · ArcGIS',
      },
      {
        group: 'Delivery',
        items: 'Permits · Estimates · Inspection',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/kevinokonjo',
        url: 'https://example.com',
      },
    ],
    certifications: ['Professional Engineer, Texas', 'OSHA 30 (2023)'],
    custom: [
      {
        heading: 'Projects',
        entries: [
          {
            title: 'Bayou Park Detention',
            detail: '$24M, 2023',
          },
        ],
      },
    ],
  },
  ribbon: {
    name: 'Paloma Reyes-Hart',
    role: 'Event Producer',
    contact: 'paloma.rh@example.com · (702) 555-0141 · Las Vegas, NV',
    summary:
      'Event producer for conferences and brand launches of up to 5,000 guests. Runs of show that keep to the minute and budgets that keep to the dollar.',
    experience: [
      {
        title: 'Senior Event Producer',
        org: 'Marquee & Co. · Las Vegas, NV',
        dates: '2020-06 — Present',
        bullets: [
          'Produced a 5,000-guest tech conference three years running, 4.8/5 attendee rating.',
          'Renegotiated venue contracts; costs down 14% on the same footprint.',
        ],
      },
      {
        title: 'Event Manager',
        org: 'Halcyon Hotels · Phoenix, AZ',
        dates: '2017-03 — 2020-05',
        bullets: ['Ran 120 weddings and corporate events a year.'],
      },
      {
        title: 'Event Coordinator',
        org: 'Sunbelt Expos · Phoenix, AZ',
        dates: '2015-05 — 2017-02',
        bullets: ['Coordinated exhibitors for trade shows.'],
      },
    ],
    education: [
      {
        degree: 'BS, Hospitality Management',
        school: 'UNLV',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Production',
        items: 'Run of show · AV · Staging',
      },
      {
        group: 'Planning',
        items: 'Budgets · Vendors · Contracts',
      },
      {
        group: 'Tools',
        items: 'Cvent · Asana · Excel',
      },
    ],
    links: [
      {
        label: 'palomareyeshart.example.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Meeting Professional (CMP)'],
    custom: [
      {
        heading: 'Events',
        entries: [
          {
            title: 'Lumen Summit',
            detail: '5,000 guests, 2024',
          },
        ],
      },
    ],
  },
  keystone: {
    name: 'Brianna Collins',
    role: 'Retail Store Manager',
    contact: 'b.collins@example.com · (614) 555-0172 · Columbus, OH',
    summary:
      'Store manager of eight years running high-volume apparel stores. Builds teams that hit sales targets, keep shrink low and turn first-time visitors into regulars.',
    experience: [
      {
        title: 'Store Manager',
        org: 'Northline Outfitters · Columbus, OH',
        dates: '2020-04 — Present',
        bullets: [
          'Grew annual sales 18% to $6.2M across a 40-person team.',
          'Cut shrink from 2.1% to 0.9% with a new receiving routine.',
        ],
      },
      {
        title: 'Assistant Store Manager',
        org: 'Brightway Home · Dayton, OH',
        dates: '2017-02 — 2020-03',
        bullets: ['Ran scheduling and payroll for 25 associates.'],
      },
      {
        title: 'Sales Lead',
        org: 'Brightway Home · Dayton, OH',
        dates: '2015-06 — 2017-01',
        bullets: ['Top seller in the district two quarters running.'],
      },
    ],
    education: [
      {
        degree: 'BA, Business Administration',
        school: 'Ohio State University',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Operations',
        items: 'Inventory · Scheduling · Loss prevention',
      },
      {
        group: 'Leadership',
        items: 'Hiring · Coaching · Training',
      },
      {
        group: 'Tools',
        items: 'Shopify POS · Excel · Workday',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/briannacollins',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Retail Management Professional'],
    custom: [
      {
        heading: 'Awards',
        entries: [
          {
            title: 'District Manager of the Year',
            detail: '2023',
          },
        ],
      },
    ],
  },
  marker: {
    name: 'Naomi Fischer',
    role: 'Nonprofit Program Coordinator',
    contact: 'naomi.fischer@example.com · (503) 555-0129 · Portland, OR',
    summary:
      'Program coordinator for youth literacy nonprofits. Recruits and trains volunteers, writes the grant reports and keeps 300 families coming back each term.',
    experience: [
      {
        title: 'Program Coordinator',
        org: 'ReadWell Portland · Portland, OR',
        dates: '2021-08 — Present',
        bullets: [
          'Grew the after-school reading program from 120 to 300 children.',
          'Wrote reports that renewed a $240K state grant twice.',
        ],
      },
      {
        title: 'Volunteer Manager',
        org: 'Open Pages Library Fund · Salem, OR',
        dates: '2018-09 — 2021-07',
        bullets: ['Recruited and trained 150 volunteer tutors a year.'],
      },
      {
        title: 'AmeriCorps Member',
        org: 'City Year · Seattle, WA',
        dates: '2017-08 — 2018-06',
        bullets: ['Tutored ninth graders in reading and maths.'],
      },
    ],
    education: [
      {
        degree: 'BA, Education Studies',
        school: 'University of Oregon',
        dates: '2013 — 2017',
      },
    ],
    skills: [
      {
        group: 'Programs',
        items: 'Curriculum · Outreach · Evaluation',
      },
      {
        group: 'Funding',
        items: 'Grant writing · Reporting · Donor care',
      },
      {
        group: 'Tools',
        items: 'Salesforce NPSP · Canva · Google Workspace',
      },
    ],
    links: [
      {
        label: 'naomifischer.example.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Volunteer Administrator (CVA)'],
    custom: [
      {
        heading: 'Volunteering',
        entries: [
          {
            title: 'Board member, Lents Community Garden',
            detail: '2020 — Present',
          },
        ],
      },
    ],
  },
  plate: {
    name: 'Victoria Hale',
    role: 'Real Estate Agent',
    contact: 'victoria.hale@example.com · (480) 555-0163 · Scottsdale, AZ',
    summary:
      'Residential agent closing $40M a year in luxury and first-home sales. Prices homes to sell in weeks, negotiates hard and keeps clients for their next move.',
    experience: [
      {
        title: 'Associate Broker',
        org: 'Saguaro Realty Group · Scottsdale, AZ',
        dates: '2019-01 — Present',
        bullets: [
          'Closed 62 transactions worth $41M in 2024.',
          'Sold listings in 18 days on average against a market 34.',
        ],
      },
      {
        title: 'Buyer’s Agent',
        org: 'Desert Key Homes · Tempe, AZ',
        dates: '2016-03 — 2018-12',
        bullets: ['Helped 90 first-time buyers into homes.'],
      },
      {
        title: 'Leasing Consultant',
        org: 'Canyon View Apartments · Mesa, AZ',
        dates: '2014-06 — 2016-02',
        bullets: ['Kept a 300-unit community at 97% occupancy.'],
      },
    ],
    education: [
      {
        degree: 'BS, Marketing',
        school: 'Arizona State University',
        dates: '2010 — 2014',
      },
    ],
    skills: [
      {
        group: 'Sales',
        items: 'Negotiation · Pricing · Staging',
      },
      {
        group: 'Marketing',
        items: 'Listings · Open houses · Social',
      },
      {
        group: 'Tools',
        items: 'MLS · Dotloop · Canva',
      },
    ],
    links: [
      {
        label: 'victoriahale.example.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Arizona Real Estate Broker License'],
    custom: [
      {
        heading: 'Awards',
        entries: [
          {
            title: 'Top 1% of agents, Phoenix MLS',
            detail: '2023',
          },
        ],
      },
    ],
  },
  aurora: {
    name: 'Jordan Ellis',
    role: 'Growth Marketing Lead',
    contact: 'jordan.ellis@example.com · (415) 555-0186 · San Francisco, CA',
    summary:
      'Growth marketer for B2B software startups from seed to Series C. Finds the channels that work, tests them fast and turns what works into a repeatable engine.',
    experience: [
      {
        title: 'Growth Marketing Lead',
        org: 'Lumio · San Francisco, CA',
        dates: '2021-05 — Present',
        bullets: [
          'Took self-serve sign-ups from 2K to 11K a month in 18 months.',
          'Cut paid acquisition cost 38% by moving spend to lifecycle email.',
        ],
      },
      {
        title: 'Performance Marketer',
        org: 'Quanta Apps · Oakland, CA',
        dates: '2018-07 — 2021-04',
        bullets: ['Managed $3M a year across search and social.'],
      },
      {
        title: 'Marketing Associate',
        org: 'Brightloop · San Jose, CA',
        dates: '2016-08 — 2018-06',
        bullets: ['Launched the company blog to 40K monthly readers.'],
      },
    ],
    education: [
      {
        degree: 'BA, Communication',
        school: 'UC Davis',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      {
        group: 'Growth',
        items: 'Experiments · Funnels · Lifecycle',
      },
      {
        group: 'Channels',
        items: 'Paid search · Paid social · SEO',
      },
      {
        group: 'Tools',
        items: 'Amplitude · HubSpot · Looker',
      },
    ],
    links: [
      {
        label: 'jordanellis.example.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Google Ads Search Certification'],
    custom: [
      {
        heading: 'Talks',
        entries: [
          {
            title: 'SaaStr Annual, Growth track',
            detail: '2024',
          },
        ],
      },
    ],
  },
  forge: {
    name: 'Ray Kowalski',
    role: 'Licensed Journeyman Electrician',
    contact: 'ray.kowalski@example.com · (412) 555-0155 · Pittsburgh, PA',
    summary:
      'Journeyman electrician of eleven years in commercial and industrial work. Reads the drawings, runs the crew and passes inspection the first time.',
    experience: [
      {
        title: 'Lead Electrician',
        org: 'Allegheny Electric Co. · Pittsburgh, PA',
        dates: '2019-03 — Present',
        bullets: [
          'Led crews of six on a $12M hospital wing fit-out.',
          'Zero recordable incidents across 40,000 crew hours.',
        ],
      },
      {
        title: 'Journeyman Electrician',
        org: 'Three Rivers Power · Pittsburgh, PA',
        dates: '2016-05 — 2019-02',
        bullets: ['Installed switchgear and controls in two plants.'],
      },
      {
        title: 'Apprentice Electrician',
        org: 'IBEW Local 5 · Pittsburgh, PA',
        dates: '2012-06 — 2016-04',
        bullets: ['Completed 8,000 hours under a master electrician.'],
      },
    ],
    education: [
      {
        degree: 'Electrical Apprenticeship',
        school: 'IBEW Local 5 JATC',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      {
        group: 'Electrical',
        items: 'Conduit · Switchgear · Motor controls',
      },
      {
        group: 'Safety',
        items: 'NFPA 70E · Lockout/tagout · OSHA 30',
      },
      {
        group: 'Tools',
        items: 'Fluke meters · Bluebeam · Benders',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/raykowalski',
        url: 'https://example.com',
      },
    ],
    certifications: ['Pennsylvania Journeyman Electrician License'],
    custom: [
      {
        heading: 'Training',
        entries: [
          {
            title: 'OSHA 30-Hour Construction',
            detail: '2022',
          },
        ],
      },
    ],
  },
  bistro: {
    name: 'Isabelle Moreau',
    role: 'Restaurant General Manager',
    contact: 'i.moreau@example.com · (504) 555-0137 · New Orleans, LA',
    summary:
      'General manager of full-service restaurants with a hundred covers a night. Runs a warm floor, a tight P&L and a team that stays.',
    experience: [
      {
        title: 'General Manager',
        org: 'Maison Cyprès · New Orleans, LA',
        dates: '2020-02 — Present',
        bullets: [
          'Raised revenue 22% while holding labour at 29% of sales.',
          'Earned a Michelin Bib Gourmand in the first year.',
        ],
      },
      {
        title: 'Assistant General Manager',
        org: 'Le Petit Quai · Baton Rouge, LA',
        dates: '2017-04 — 2020-01',
        bullets: ['Trained 30 servers on wine and service standards.'],
      },
      {
        title: 'Floor Manager',
        org: 'The Oyster House · Lafayette, LA',
        dates: '2015-03 — 2017-03',
        bullets: ['Ran service for 250 covers on weekend nights.'],
      },
    ],
    education: [
      {
        degree: 'BS, Hospitality Management',
        school: 'Louisiana State University',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Operations',
        items: 'P&L · Labour · Inventory',
      },
      {
        group: 'Service',
        items: 'Wine · Events · Guest relations',
      },
      {
        group: 'Tools',
        items: 'Toast · OpenTable · 7shifts',
      },
    ],
    links: [
      {
        label: 'isabellemoreau.example.com',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Sommelier, Court of Master Sommeliers'],
    custom: [
      {
        heading: 'Awards',
        entries: [
          {
            title: 'Bib Gourmand, Maison Cyprès',
            detail: '2021',
          },
        ],
      },
    ],
  },
  matrix: {
    name: 'Anil Varma',
    role: 'Systems Administrator',
    contact: 'anil.varma@example.com · (972) 555-0118 · Dallas, TX',
    summary:
      'Systems administrator for a 2,000-seat company running hybrid cloud. Automates the routine, patches on time and keeps uptime above 99.95%.',
    experience: [
      {
        title: 'Senior Systems Administrator',
        org: 'Lonestar Freight · Dallas, TX',
        dates: '2020-09 — Present',
        bullets: [
          'Moved 180 servers to Azure with no unplanned downtime.',
          'Automated patching; monthly cycle down from 5 days to 1.',
        ],
      },
      {
        title: 'Systems Administrator',
        org: 'Pinnacle Health · Plano, TX',
        dates: '2017-06 — 2020-08',
        bullets: ['Ran Active Directory for 4,000 accounts.'],
      },
      {
        title: 'IT Support Specialist',
        org: 'Metroplex Credit Union · Irving, TX',
        dates: '2015-07 — 2017-05',
        bullets: ['Closed 90% of tickets on first contact.'],
      },
    ],
    education: [
      {
        degree: 'BS, Information Technology',
        school: 'University of Texas at Dallas',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Platforms',
        items: 'Azure · VMware · Windows Server',
      },
      {
        group: 'Automation',
        items: 'PowerShell · Ansible · Terraform',
      },
      {
        group: 'Security',
        items: 'Intune · Defender · Okta',
      },
    ],
    links: [
      {
        label: 'github.com/anilvarma',
        url: 'https://example.com',
      },
    ],
    certifications: ['Microsoft Certified: Azure Administrator'],
    custom: [
      {
        heading: 'Projects',
        entries: [
          {
            title: 'Self-service password reset',
            detail: 'Saved 600 tickets a month',
          },
        ],
      },
    ],
  },
  campus: {
    name: 'Maya Chen',
    role: 'Computer Science Graduate',
    contact: 'maya.chen@example.com · (734) 555-0194 · Ann Arbor, MI',
    summary:
      'Computer science graduate with two software internships and a shipped open-source library. Looking for a first role in backend engineering.',
    experience: [
      {
        title: 'Software Engineering Intern',
        org: 'Aperture Labs · Detroit, MI',
        dates: '2025-05 — 2025-08',
        bullets: [
          'Built an internal API serving 2M requests a day.',
          'Cut a nightly batch job from 3 hours to 40 minutes.',
        ],
      },
      {
        title: 'Teaching Assistant, Data Structures',
        org: 'University of Michigan · Ann Arbor, MI',
        dates: '2024-09 — 2025-04',
        bullets: ['Ran weekly labs for 60 students.'],
      },
      {
        title: 'Web Development Intern',
        org: 'Huron Media · Ann Arbor, MI',
        dates: '2024-05 — 2024-08',
        bullets: ['Shipped the redesign of a news site.'],
      },
    ],
    education: [
      {
        degree: 'BSE, Computer Science',
        school: 'University of Michigan',
        dates: '2022 — 2026',
      },
    ],
    skills: [
      {
        group: 'Languages',
        items: 'Python · Java · TypeScript',
      },
      {
        group: 'Coursework',
        items: 'Algorithms · Databases · Operating systems',
      },
      {
        group: 'Tools',
        items: 'Git · Docker · PostgreSQL',
      },
    ],
    links: [
      {
        label: 'github.com/mayachen',
        url: 'https://example.com',
      },
    ],
    certifications: ['AWS Certified Cloud Practitioner'],
    custom: [
      {
        heading: 'Projects',
        entries: [
          {
            title: 'tinyqueue, open-source job queue',
            detail: '1,200 GitHub stars',
          },
        ],
      },
    ],
  },
  civic: {
    name: 'Darnell Brooks',
    role: 'Program Analyst',
    contact: 'darnell.brooks@example.com · (703) 555-0147 · Arlington, VA',
    summary:
      'Program analyst and Army veteran with twelve years in logistics and federal programs. Tracks budgets to the dollar and writes the briefings that decide them.',
    experience: [
      {
        title: 'Program Analyst',
        org: 'U.S. Department of Transportation · Washington, DC',
        dates: '2020-10 — Present',
        bullets: [
          'Tracked a $340M grant program across 48 states.',
          'Wrote the quarterly briefings for the deputy secretary.',
        ],
      },
      {
        title: 'Logistics Officer',
        org: 'U.S. Army · Fort Liberty, NC',
        dates: '2014-06 — 2020-09',
        bullets: ['Led supply for a 900-soldier battalion; 98% readiness.'],
      },
      {
        title: 'Supply Specialist',
        org: 'U.S. Army · Fort Hood, TX',
        dates: '2012-01 — 2014-05',
        bullets: ['Managed $8M of equipment with no losses.'],
      },
    ],
    education: [
      {
        degree: 'MPA, Public Administration',
        school: 'George Mason University',
        dates: '2018 — 2020',
      },
    ],
    skills: [
      {
        group: 'Analysis',
        items: 'Budgets · Performance measures · Briefings',
      },
      {
        group: 'Programs',
        items: 'Grants · Compliance · Contracts',
      },
      {
        group: 'Tools',
        items: 'Excel · Tableau · SAP',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/darnellbrooks',
        url: 'https://example.com',
      },
    ],
    certifications: ['Project Management Professional (PMP)'],
    custom: [
      {
        heading: 'Clearance',
        entries: [
          {
            title: 'Secret security clearance',
            detail: 'Active',
          },
        ],
      },
    ],
  },
  duo: {
    name: 'Catherine Sloane',
    role: 'Management Consultant',
    contact: 'c.sloane@example.com · (617) 555-0123 · Boston, MA',
    summary:
      'Management consultant leading operations and cost programmes for industrial and consumer clients. Turns a diagnosis into a plan a client team can run.',
    experience: [
      {
        title: 'Engagement Manager',
        org: 'Harbor & Lane Consulting · Boston, MA',
        dates: '2021-01 — Present',
        bullets: [
          'Led a $45M cost programme for a consumer goods client.',
          'Managed teams of six across three countries.',
        ],
      },
      {
        title: 'Senior Consultant',
        org: 'Harbor & Lane Consulting · Boston, MA',
        dates: '2018-08 — 2020-12',
        bullets: ['Redesigned the supply chain of a medical device maker.'],
      },
      {
        title: 'Business Analyst',
        org: 'Tidewater Partners · New York, NY',
        dates: '2016-07 — 2018-07',
        bullets: ['Built the models behind 12 client proposals.'],
      },
    ],
    education: [
      {
        degree: 'MBA',
        school: 'Tuck School of Business',
        dates: '2014 — 2016',
      },
    ],
    skills: [
      {
        group: 'Strategy',
        items: 'Operations · Cost · Due diligence',
      },
      {
        group: 'Delivery',
        items: 'Workshops · Change · Roadmaps',
      },
      {
        group: 'Tools',
        items: 'Excel · PowerPoint · Alteryx',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/catherinesloane',
        url: 'https://example.com',
      },
    ],
    certifications: ['Lean Six Sigma Black Belt'],
    custom: [
      {
        heading: 'Key achievements',
        entries: [
          {
            title: '$120M of savings delivered',
            detail: '2019 — 2024',
          },
        ],
      },
    ],
  },
  halo: {
    name: 'Jasmine Holt',
    role: 'Customer Experience Manager',
    contact: 'j.holt@example.com · (503) 555-0141 · Portland, OR',
    summary:
      'Customer experience manager who leads support and front-of-house teams. Keeps service warm and fast while the volume grows.',
    experience: [
      {
        title: 'Customer Experience Manager',
        org: 'Evergreen Outfitters · Portland, OR',
        dates: '2021-04 — Present',
        bullets: [
          'Raised customer satisfaction from 82% to 94% in two years.',
          'Led a team of 28 across chat, phone and stores.',
        ],
      },
      {
        title: 'Store Manager',
        org: 'Evergreen Outfitters · Seattle, WA',
        dates: '2018-02 — 2021-03',
        bullets: ['Grew yearly store sales by 18%.'],
      },
      {
        title: 'Customer Service Lead',
        org: 'Cascade Telecom · Tacoma, WA',
        dates: '2015-06 — 2018-01',
        bullets: ['Cut average wait times from 9 to 3 minutes.'],
      },
    ],
    education: [
      {
        degree: 'BA, Communication',
        school: 'Portland State University',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Service',
        items: 'Escalations · Coaching · Service recovery',
      },
      {
        group: 'Operations',
        items: 'Scheduling · Quality reviews · Onboarding',
      },
      {
        group: 'Tools',
        items: 'Zendesk · Salesforce · Shopify',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/jasmineholt',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Customer Experience Professional'],
    custom: [
      {
        heading: 'Recognition',
        entries: [
          {
            title: 'Regional manager of the year',
            detail: '2022',
          },
        ],
      },
    ],
  },
  fern: {
    name: 'Owen Marsh',
    role: 'Sustainability Program Manager',
    contact: 'o.marsh@example.com · (802) 555-0172 · Burlington, VT',
    summary:
      'Sustainability program manager who turns climate targets into projects farms and plants can run. Measures what changes, then reports it plainly.',
    experience: [
      {
        title: 'Sustainability Program Manager',
        org: 'Green Mountain Dairy Co-op · Burlington, VT',
        dates: '2020-09 — Present',
        bullets: [
          'Cut scope 1 and 2 emissions by 31% across 40 member farms.',
          'Secured $2.4M in state grants for methane capture.',
        ],
      },
      {
        title: 'Environmental Analyst',
        org: 'Lakeshore Consulting · Albany, NY',
        dates: '2017-05 — 2020-08',
        bullets: ['Ran life-cycle assessments for 15 food producers.'],
      },
      {
        title: 'Field Technician',
        org: 'Northern Soil Lab · Ithaca, NY',
        dates: '2015-06 — 2017-04',
        bullets: ['Sampled and logged soil health at 120 sites.'],
      },
    ],
    education: [
      {
        degree: 'MS, Environmental Science',
        school: 'University of Vermont',
        dates: '2013 — 2015',
      },
    ],
    skills: [
      {
        group: 'Climate',
        items: 'GHG accounting · Life-cycle assessment · Targets',
      },
      {
        group: 'Agriculture',
        items: 'Soil health · Grazing plans · Water quality',
      },
      {
        group: 'Tools',
        items: 'ArcGIS · Excel · SimaPro',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/owenmarsh',
        url: 'https://example.com',
      },
    ],
    certifications: ['GHG Protocol Corporate Standard'],
    custom: [
      {
        heading: 'Volunteering',
        entries: [
          {
            title: 'Watershed council member',
            detail: '2019 — Present',
          },
        ],
      },
    ],
  },
  passport: {
    name: 'Amélie Durand',
    role: 'Conference Interpreter (FR · EN · ES)',
    contact: 'a.durand@example.com · (212) 555-0190 · New York, NY',
    summary:
      'Conference interpreter and translator working between French, English and Spanish. Prepares every assignment so the room hears the speaker, not the interpreter.',
    experience: [
      {
        title: 'Staff Interpreter',
        org: 'Atlantic Trade Council · New York, NY',
        dates: '2019-03 — Present',
        bullets: [
          'Interprets 60 summit and board sessions a year.',
          'Built the glossary used by eight interpreters.',
        ],
      },
      {
        title: 'Freelance Translator',
        org: 'Self-employed · Montreal, QC',
        dates: '2016-01 — 2019-02',
        bullets: ['Translated 400,000 words of legal and medical text.'],
      },
      {
        title: 'Tour Program Coordinator',
        org: 'Voyages Laurentides · Quebec City, QC',
        dates: '2014-05 — 2015-12',
        bullets: ['Ran tours for 1,200 visitors from 14 countries.'],
      },
    ],
    education: [
      {
        degree: 'MA, Conference Interpreting',
        school: 'Université de Genève',
        dates: '2012 — 2014',
      },
    ],
    skills: [
      {
        group: 'Interpreting',
        items: 'Simultaneous · Consecutive · Whispered',
      },
      {
        group: 'Translation',
        items: 'Legal · Medical · Trade',
      },
      {
        group: 'Tools',
        items: 'Trados · Interprefy · Zoom',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/ameliedurand',
        url: 'https://example.com',
      },
    ],
    certifications: ['ATA Certified Translator (French to English)'],
    custom: [
      {
        heading: 'Memberships',
        entries: [
          {
            title: 'AIIC pre-candidate',
            detail: '2021 — Present',
          },
        ],
      },
    ],
  },
  balance: {
    name: 'Patrick Nolan',
    role: 'Senior Program Manager',
    contact: 'p.nolan@example.com · (704) 555-0186 · Charlotte, NC',
    summary:
      'Program manager who runs multi-team delivery programs in operations and IT. Keeps scope, budget and people pointed at the same date.',
    experience: [
      {
        title: 'Senior Program Manager',
        org: 'Piedmont Health Systems · Charlotte, NC',
        dates: '2020-07 — Present',
        bullets: [
          'Delivered a $14M records migration across 9 hospitals.',
          'Runs a portfolio of 12 projects and 60 people.',
        ],
      },
      {
        title: 'Project Manager',
        org: 'Carolina Freight · Raleigh, NC',
        dates: '2017-03 — 2020-06',
        bullets: ['Launched a routing system that cut fuel use by 9%.'],
      },
      {
        title: 'Business Analyst',
        org: 'Bluewater Bank · Richmond, VA',
        dates: '2014-08 — 2017-02',
        bullets: ['Wrote requirements for 5 branch systems.'],
      },
    ],
    education: [
      {
        degree: 'BS, Industrial Engineering',
        school: 'Virginia Tech',
        dates: '2010 — 2014',
      },
    ],
    skills: [
      {
        group: 'Delivery',
        items: 'Roadmaps · Budgets · Risk and issue logs',
      },
      {
        group: 'Methods',
        items: 'Agile · Waterfall · Change management',
      },
      {
        group: 'Tools',
        items: 'Jira · MS Project · Smartsheet',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/patricknolan',
        url: 'https://example.com',
      },
    ],
    certifications: ['Project Management Professional (PMP)'],
    custom: [
      {
        heading: 'Volunteering',
        entries: [
          {
            title: 'Mentor, PMI Carolinas chapter',
            detail: '2021 — Present',
          },
        ],
      },
    ],
  },
  reel: {
    name: 'Miles Garrett',
    role: 'Post-Production Supervisor',
    contact: 'm.garrett@example.com · (323) 555-0118 · Los Angeles, CA',
    summary:
      'Post-production supervisor for scripted series and features. Delivers on schedule by planning the edit, sound and finishing as one pipeline.',
    experience: [
      {
        title: 'Post-Production Supervisor',
        org: 'Sunset Lane Pictures · Los Angeles, CA',
        dates: '2020-02 — Present',
        bullets: [
          'Delivered 3 series of 10 episodes each, on schedule.',
          'Cut finishing costs 15% by bringing color in-house.',
        ],
      },
      {
        title: 'Post Coordinator',
        org: 'Redwood Media · Burbank, CA',
        dates: '2017-08 — 2020-01',
        bullets: ['Tracked 2,000 VFX shots across four vendors.'],
      },
      {
        title: 'Assistant Editor',
        org: 'Harbor Films · Vancouver, BC',
        dates: '2015-03 — 2017-07',
        bullets: ['Prepared dailies for two feature films.'],
      },
    ],
    education: [
      {
        degree: 'BFA, Film Production',
        school: 'Chapman University',
        dates: '2011 — 2015',
      },
    ],
    skills: [
      {
        group: 'Post',
        items: 'Scheduling · Budgets · Deliverables',
      },
      {
        group: 'Editorial',
        items: 'Avid Media Composer · Conform · Dailies',
      },
      {
        group: 'Finishing',
        items: 'DaVinci Resolve · Pro Tools · QC',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/milesgarrett',
        url: 'https://example.com',
      },
    ],
    certifications: ['Avid Certified User: Media Composer'],
    custom: [
      {
        heading: 'Credits',
        entries: [
          {
            title: 'Harbor Lights (series)',
            detail: '2022 — 2024',
          },
        ],
      },
    ],
  },
  block: {
    name: 'Zara Quinn',
    role: 'Senior Product Designer',
    contact: 'zara.quinn@example.com · (512) 555-0163 · Austin, TX',
    summary:
      'Product designer who ships design systems and the features built on them. Prototypes in code to settle questions before they reach engineering.',
    experience: [
      {
        title: 'Senior Product Designer',
        org: 'Loop Labs · Austin, TX',
        dates: '2021-06 — Present',
        bullets: [
          'Led the design system used by 6 product teams.',
          'Raised trial-to-paid conversion by 11% with a new onboarding.',
        ],
      },
      {
        title: 'Product Designer',
        org: 'Brightcart · Remote',
        dates: '2018-09 — 2021-05',
        bullets: ['Designed checkout used by 2M shoppers a month.'],
      },
      {
        title: 'UX Designer',
        org: 'Pixelwell Studio · Dallas, TX',
        dates: '2016-07 — 2018-08',
        bullets: ['Shipped 9 client apps from research to launch.'],
      },
    ],
    education: [
      {
        degree: 'BFA, Interaction Design',
        school: 'California College of the Arts',
        dates: '2012 — 2016',
      },
    ],
    skills: [
      {
        group: 'Design',
        items: 'Design systems · Prototyping · Interaction',
      },
      {
        group: 'Research',
        items: 'Usability tests · Interviews · Journey maps',
      },
      {
        group: 'Code',
        items: 'React · CSS · Figma plugins',
      },
    ],
    links: [
      {
        label: 'zaraquinn.design',
        url: 'https://example.com',
      },
    ],
    certifications: ['Nielsen Norman UX Certificate'],
    custom: [
      {
        heading: 'Talks',
        entries: [
          {
            title: 'Design systems at scale, Config',
            detail: '2023',
          },
        ],
      },
    ],
  },
  lab: {
    name: 'Dr. Nadia Petrov',
    role: 'Senior Research Scientist',
    contact: 'n.petrov@example.com · (617) 555-0155 · Cambridge, MA',
    summary:
      'Research scientist in cell biology and assay development. Takes assays from the bench to screening, with the controls that make the data trusted.',
    experience: [
      {
        title: 'Senior Research Scientist',
        org: 'Helix Therapeutics · Cambridge, MA',
        dates: '2020-01 — Present',
        bullets: [
          'Developed 4 cell-based assays now used in screening.',
          'Cut assay variability from 18% to 6%.',
        ],
      },
      {
        title: 'Postdoctoral Fellow',
        org: 'Whitmore Institute · Boston, MA',
        dates: '2016-09 — 2019-12',
        bullets: ['Published 5 papers on stress signalling in T cells.'],
      },
      {
        title: 'Research Associate',
        org: 'Novabio · Worcester, MA',
        dates: '2013-06 — 2016-08',
        bullets: ['Ran ELISA and flow cytometry for 3 programs.'],
      },
    ],
    education: [
      {
        degree: 'PhD, Molecular Biology',
        school: 'Brandeis University',
        dates: '2010 — 2016',
      },
    ],
    skills: [
      {
        group: 'Assays',
        items: 'Cell-based assays · ELISA · Flow cytometry',
      },
      {
        group: 'Molecular',
        items: 'CRISPR · qPCR · Western blot',
      },
      {
        group: 'Data',
        items: 'GraphPad Prism · R · Benchling',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/nadiapetrov',
        url: 'https://example.com',
      },
    ],
    certifications: ['Good Laboratory Practice (GLP)'],
    custom: [
      {
        heading: 'Publications',
        entries: [
          {
            title: 'Stress signalling in effector T cells, Cell Reports',
            detail: '2019',
          },
        ],
      },
    ],
  },
  frame: {
    name: 'Gregory Ashford',
    role: 'Compliance Manager',
    contact: 'g.ashford@example.com · (860) 555-0137 · Hartford, CT',
    summary:
      'Compliance manager in insurance and financial services. Builds controls that pass the audit and that the business can live with.',
    experience: [
      {
        title: 'Compliance Manager',
        org: 'Constitution Mutual Insurance · Hartford, CT',
        dates: '2019-04 — Present',
        bullets: [
          'Closed 23 regulatory findings ahead of the next exam.',
          'Rolled out a conduct risk program for 900 staff.',
        ],
      },
      {
        title: 'Senior Internal Auditor',
        org: 'Granite Bancorp · Providence, RI',
        dates: '2016-02 — 2019-03',
        bullets: ['Led 30 audits of lending and treasury controls.'],
      },
      {
        title: 'Audit Associate',
        org: 'Whitlock & Pryor LLP · Boston, MA',
        dates: '2013-09 — 2016-01',
        bullets: ['Tested SOX controls for 6 public clients.'],
      },
    ],
    education: [
      {
        degree: 'BS, Accounting',
        school: 'Boston College',
        dates: '2009 — 2013',
      },
    ],
    skills: [
      {
        group: 'Compliance',
        items: 'Regulatory exams · Policies · Conduct risk',
      },
      {
        group: 'Audit',
        items: 'SOX · Control testing · Risk assessment',
      },
      {
        group: 'Tools',
        items: 'AuditBoard · Excel · Tableau',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/gregoryashford',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Internal Auditor (CIA)'],
    custom: [
      {
        heading: 'Board roles',
        entries: [
          {
            title: 'Treasurer, Hartford Food Bank',
            detail: '2020 — Present',
          },
        ],
      },
    ],
  },
  haven: {
    name: 'Rosa Delgado, LCSW',
    role: 'Licensed Clinical Social Worker',
    contact: 'r.delgado@example.com · (505) 555-0128 · Albuquerque, NM',
    summary:
      'Clinical social worker supporting families through crisis, grief and recovery. Coordinates care so no one has to tell their story twice.',
    experience: [
      {
        title: 'Clinical Social Worker',
        org: 'Mesa Family Health · Albuquerque, NM',
        dates: '2019-08 — Present',
        bullets: [
          'Carries a caseload of 45 adults and families.',
          'Started a grief group that has met weekly for four years.',
        ],
      },
      {
        title: 'Case Manager',
        org: 'Sandia Youth Services · Santa Fe, NM',
        dates: '2016-06 — 2019-07',
        bullets: ['Placed 120 young people in stable housing.'],
      },
      {
        title: 'Crisis Line Counselor',
        org: 'Rio Grande Crisis Center · Las Cruces, NM',
        dates: '2014-09 — 2016-05',
        bullets: ['Answered more than 3,000 crisis calls.'],
      },
    ],
    education: [
      {
        degree: 'MSW, Social Work',
        school: 'University of New Mexico',
        dates: '2012 — 2014',
      },
    ],
    skills: [
      {
        group: 'Clinical',
        items: 'Trauma-informed care · CBT · Crisis intervention',
      },
      {
        group: 'Practice',
        items: 'Case management · Family therapy · Groups',
      },
      {
        group: 'Languages',
        items: 'English · Spanish',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/rosadelgado',
        url: 'https://example.com',
      },
    ],
    certifications: ['Licensed Clinical Social Worker, New Mexico'],
    custom: [
      {
        heading: 'Volunteering',
        entries: [
          {
            title: 'Board member, Casa de Paz shelter',
            detail: '2018 — Present',
          },
        ],
      },
    ],
  },
  fold: {
    name: 'Helen Brightwater',
    role: 'Executive Assistant to the CEO',
    contact: 'h.brightwater@example.com · (312) 555-0104 · Chicago, IL',
    summary:
      "Executive assistant who runs the CEO's calendar, travel and board meetings. Keeps the office calm and nothing falling through.",
    experience: [
      {
        title: 'Executive Assistant to the CEO',
        org: 'Lakefront Logistics · Chicago, IL',
        dates: '2020-03 — Present',
        bullets: [
          'Prepares 4 board meetings and 12 investor visits a year.',
          'Cut travel spend by 22% with a new booking policy.',
        ],
      },
      {
        title: 'Office Manager',
        org: 'Prairie Analytics · Chicago, IL',
        dates: '2016-05 — 2020-02',
        bullets: ['Ran office moves for 140 staff across two floors.'],
      },
      {
        title: 'Administrative Assistant',
        org: 'Riverside Law Group · Milwaukee, WI',
        dates: '2013-08 — 2016-04',
        bullets: ['Managed calendars for five partners.'],
      },
    ],
    education: [
      {
        degree: 'BA, Business Administration',
        school: 'DePaul University',
        dates: '2009 — 2013',
      },
    ],
    skills: [
      {
        group: 'Support',
        items: 'Calendar management · Travel · Board papers',
      },
      {
        group: 'Office',
        items: 'Vendors · Budgets · Onboarding',
      },
      {
        group: 'Tools',
        items: 'Outlook · Concur · Notion',
      },
    ],
    links: [
      {
        label: 'linkedin.com/in/helenbrightwater',
        url: 'https://example.com',
      },
    ],
    certifications: ['Certified Administrative Professional (CAP)'],
    custom: [
      {
        heading: 'Recognition',
        entries: [
          {
            title: 'Employee of the year',
            detail: '2022',
          },
        ],
      },
    ],
  },
};
