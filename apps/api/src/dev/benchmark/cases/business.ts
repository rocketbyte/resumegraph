import { benchmarkCase } from './case.js';

export const seniorAccountant = benchmarkCase({
  id: 'senior-accountant',
  covers:
    'accounting, a long resume of about 1,400 words, answers in two roles',
  layout: 'standard',
  resume: {
    name: 'Rosalind Achterberg',
    headline: 'Senior Accountant',
    contact: {
      email: 'rosalind.achterberg@example.com',
      phone: '+1 555 0134',
      location: 'Milwaukee, WI',
    },
    summary:
      'Senior accountant with experience across manufacturing, food distribution and public practice. Runs the month-end close for a group of four legal entities, prepares the schedules the external auditors ask for, and is the person colleagues in purchasing and operations call when a number does not look right. Comfortable in large spreadsheets and in ERP systems, and used to explaining accounting to people who are not accountants.',
    experience: [
      {
        company: 'Lakeshore Castings',
        title: 'Senior Accountant',
        start: '2018-04',
        end: 'Present',
        bullets: [
          'Run the month-end close for four legal entities, including journal entries, accruals, prepaid expenses and the intercompany eliminations between the foundry and the machining business.',
          'Shortened the close from ten working days to six by moving recurring entries to templates and agreeing a cut-off calendar with purchasing, receiving and payroll.',
          'Prepare the balance sheet reconciliations for 85 accounts each month and follow up every open item that is older than 60 days with the person who owns it.',
          'Prepare the schedules for the annual external audit and answer the auditors directly; the last three audits closed with no adjustments.',
          'Maintain the fixed asset register of about 2,300 items, including additions, disposals and the depreciation run, and walk the plant floor once a year to confirm the machines are where the register says.',
          'Set up the reconciliation between the purchasing cards and the ledger, so that 35 card holders now code their own spending and receipts arrive before the close instead of after it.',
          'Explain to new supervisors in their first month how their orders, scrap and overtime end up in the monthly report, using the figures of their own department as the example.',
          'Write the monthly variance commentary for the plant manager, comparing material, labour and overhead with the budget and with the same month last year.',
          'Calculate and post the standard cost updates each January with the cost engineer, and explain the inventory revaluation to the leadership team.',
          'Train two staff accountants on the close checklist and check their reconciliations before they are filed.',
          'Work with the bank on the quarterly covenant calculation and send the signed certificate on time every quarter.',
          'Review the freight and utilities accruals with the operations team every month, because both arrive late and both are large enough to change the result of a plant.',
          'Prepare the information the tax advisers need for the federal and state returns, including the depreciation differences and the apportionment of sales between states.',
          'Reconcile the inventory sub-ledger to the general ledger and trace scrap, rework and customer returns back to the production orders they belong to.',
          'Joined the project that replaced the old time clocks, checking for three pay periods that hours reached payroll and job costing correctly.',
          'Answer questions from the machining business about its own figures, and hold a half-hour session every quarter where supervisors can ask anything about the numbers on their board.',
          'Keep the list of accounting policies up to date, and wrote the policy for capitalising tooling after the auditors asked how the decision was made.',
        ],
      },
      {
        company: 'Prairie Table Foods',
        title: 'Staff Accountant',
        start: '2013-09',
        end: '2018-03',
        bullets: [
          'Prepared monthly bank, payroll and inventory reconciliations for a distributor with annual sales of $140 million and three warehouses.',
          'Handled accounts payable for 600 suppliers, including the weekly payment run and the queries that came back from it, before moving to general ledger work in 2015.',
          'Supported the move from QuickBooks to NetSuite by cleaning the supplier list, testing the opening balances and writing short guides for the warehouse clerks.',
          'Prepared sales tax returns in seven states and kept the exemption certificates for wholesale customers in order.',
          'Matched supplier rebates and promotional allowances to the contracts purchasing had signed, and chased the ones suppliers had not paid.',
          'Trained the new accounts payable clerk who took over the payment run, and wrote the checklist she still used when I left.',
          'Counted inventory with the warehouse teams at each quarter end and investigated differences between the count and the system.',
          'Found and recovered $48,000 in duplicate supplier payments by comparing two years of invoices with the bank statements.',
          'Built the weekly cash forecast the controller used to plan supplier payments during the slow winter months.',
          'Answered the information requests for a workers compensation audit and a state sales tax audit, both closed without penalties.',
          'Allocated freight, storage and cold-chain costs to product lines so that the sales team could see which customers were profitable after delivery.',
          'Processed the payroll journal for 210 employees every two weeks and reconciled the benefits deductions to the invoices from the insurers.',
          'Prepared the 1099 forms for contractors and carriers each January and corrected missing tax numbers before the deadline.',
          'Covered for the accounts receivable clerk for four months, calling customers with overdue invoices and agreeing payment plans with the smaller restaurants.',
          'Helped the controller prepare the lender package each quarter, including the receivables ageing and the inventory listing by warehouse.',
          'Set up the month-end folder structure that replaced paper binders, so that the auditors could work remotely in 2017.',
        ],
      },
      {
        company: 'Dunmore & Teale CPAs',
        title: 'Audit Associate',
        start: '2010-08',
        end: '2013-08',
        bullets: [
          'Worked on audits of manufacturers, credit unions and non-profit organisations with revenues between $5 million and $90 million.',
          'Tested cash, receivables, inventory and payroll, documented the work in the audit file and discussed exceptions with the client before raising them with the manager.',
          'Observed year-end inventory counts at eight sites, some of them starting at five in the morning, and wrote up the results the same day.',
          'Drafted financial statements and the related notes for smaller clients under US GAAP.',
          'Was asked back by three clients to lead the fieldwork in a second and third year.',
          'Helped two new associates learn the audit software during the busy season.',
          'Tested the design of basic controls such as segregation of duties, approval limits and access to the accounting system, and wrote the findings in plain language for the management letter.',
          'Performed analytical review of margins, payroll and inventory turnover, and asked the client to explain changes that did not fit what we knew of the business.',
          'Kept to a time budget for each section of the audit and told the senior early when a section was going to run over.',
          'Travelled to client sites for about half of the year, usually as part of a team of three.',
          'Prepared federal and state returns for small businesses during the tax season as a second pair of hands for the tax team.',
        ],
      },
      {
        company: 'Dunmore & Teale CPAs',
        title: 'Audit Intern',
        start: '2010-01',
        end: '2010-05',
        bullets: [
          'Footed schedules, traced invoices to the ledger and prepared confirmation letters for bank accounts and customers.',
          'Compared the draft financial statements with the trial balance and with the statements of the year before, and marked every difference for the senior to look at.',
          'Organised the permanent files of 40 clients before the office moved to a new building.',
        ],
      },
      {
        company: 'Whitefish Bay Credit Union',
        title: 'Member Services Representative',
        start: '2007-06',
        end: '2009-12',
        bullets: [
          'Opened accounts, took loan applications and balanced a cash drawer at the end of each shift while studying full time.',
          'Explained fees and statements to members and corrected errors on their accounts.',
          'Helped members who had fallen behind on a car loan fill in the forms for a new payment plan and passed them to the lending team.',
          'Counted the vault with a colleague every Friday and signed the record.',
          'Trained four new representatives on the cash handling procedure.',
        ],
      },
    ],
    education: [
      {
        school: 'Lake Michigan University',
        degree: 'BBA Accounting',
        start: '2006',
        end: '2010',
      },
    ],
    skills: [
      {
        category: 'Accounting',
        items: [
          'Month-end close',
          'Account reconciliation',
          'Fixed assets',
          'Standard costing',
          'US GAAP',
          'Sales tax',
          'Audit preparation',
        ],
      },
      {
        category: 'Systems',
        items: ['NetSuite', 'QuickBooks', 'Epicor', 'Excel', 'Power Query'],
      },
    ],
    certifications: ['Certified Public Accountant (CPA), Wisconsin'],
  },
  posting: `Accounting Manager
Ridgeline Outdoor Group, a family-owned maker of camping equipment, is looking for an Accounting Manager to report to the CFO.
What you will do: own the monthly close, manage a team of three accountants, prepare consolidated financial statements and be the main contact for our auditors.
What you need:
- CPA
- Experience managing the month-end close across several entities
- Experience preparing consolidated financial statements under US GAAP
- People management experience
- Strong Excel skills
What would help: NetSuite, experience with foreign currency, experience improving internal controls (SOX or similar).`,
  job: {
    title: 'Accounting Manager',
    company: 'Ridgeline Outdoor Group',
    seniority: 'manager',
    requirements: [
      {
        id: 'cpa',
        text: 'CPA',
        priority: 'must_have',
        keywords: ['CPA'],
        evidence: 'strong',
      },
      {
        id: 'month-end-close',
        text: 'Managing the month-end close across several entities',
        priority: 'must_have',
        keywords: ['month-end close'],
        evidence: 'strong',
      },
      {
        id: 'consolidation',
        text: 'Preparing consolidated financial statements under US GAAP',
        priority: 'must_have',
        keywords: ['consolidated financial statements', 'US GAAP'],
        evidence: 'partial',
      },
      {
        id: 'people-management',
        text: 'People management experience',
        priority: 'must_have',
        keywords: ['people management'],
        evidence: 'partial',
      },
      {
        id: 'excel',
        text: 'Strong Excel skills',
        priority: 'must_have',
        keywords: ['Excel'],
        evidence: 'partial',
      },
      {
        id: 'netsuite',
        text: 'NetSuite',
        priority: 'nice_to_have',
        keywords: ['NetSuite'],
        evidence: 'strong',
      },
      {
        id: 'foreign-currency',
        text: 'Experience with foreign currency',
        priority: 'nice_to_have',
        keywords: ['foreign currency'],
        evidence: 'none',
      },
      {
        id: 'internal-controls',
        text: 'Improving internal controls (SOX or similar)',
        priority: 'nice_to_have',
        keywords: ['internal controls', 'SOX'],
        evidence: 'partial',
      },
    ],
    role_profile: {
      field: 'Accounting — financial reporting',
      success_measures: ['days to close', 'audit adjustments'],
    },
  },
  answers: [
    {
      requirement_id: 'consolidation',
      question:
        'Have you prepared consolidated statements, and for how many entities?',
      answer:
        'Yes, at Lakeshore I prepare the consolidated income statement and balance sheet for the four entities every month in Excel. The controller reviews them.',
      where: [0],
    },
    {
      requirement_id: 'internal-controls',
      question: 'Which controls have you put in place or improved?',
      answer:
        'At Prairie Table I added a second approval for new suppliers after we found the duplicate payments. At Lakeshore I did the same for changes to bank details.',
      where: [0, 1],
    },
    {
      requirement_id: 'people-management',
      question: 'Who have you managed, and what did that involve?',
      answer:
        'I do not have direct reports. I train the two staff accountants and review their work but the controller does their appraisals.',
      where: [0],
    },
  ],
  translate_to: 'es',
  keep: [
    'NetSuite',
    'QuickBooks',
    'Epicor',
    'Excel',
    'Power Query',
    'US GAAP',
    'CPA',
  ],
  incoming: [
    {
      company: 'Lakeshore Castings LLC',
      title: 'Sr. Accountant, General Ledger',
      start: '2018-04',
      end: 'Present',
      bullets: [
        'Brought the monthly close down from ten working days to six with entry templates and a shared cut-off calendar.',
        'Lead the yearly budget upload into Epicor.',
      ],
      same_as: 0,
      duplicates: { 0: [0, 1] },
    },
    {
      company: 'Dunmore & Teale CPAs',
      title: 'Associate, Audit',
      start: '2010-08',
      end: '2013-08',
      bullets: [
        'Drafted financial statements and the related notes for smaller clients under US GAAP.',
      ],
      same_as: 2,
      duplicates: { 0: [2, 3] },
    },
  ],
});

export const accountExecutive = benchmarkCase({
  id: 'account-executive',
  covers: 'sales, numbers the writer must not change',
  layout: 'compact',
  resume: {
    name: 'Dashiell Moreau',
    headline: 'Account Executive',
    contact: { email: 'dashiell.moreau@example.com', location: 'Austin, TX' },
    summary:
      'Account executive selling scheduling software to restaurants and hotels.',
    experience: [
      {
        company: 'Tablewise Software',
        title: 'Account Executive',
        start: '2021-07',
        end: 'Present',
        bullets: [
          'Closed $1.3 million in new annual contracts in 2023, 118% of quota.',
          'Manage about 60 open opportunities in Salesforce, from first call to signature.',
          'Won the largest hotel account in the region, 34 properties, after a seven-month cycle.',
          'Wrote the demo script now used by the whole sales team.',
          'Hand each new customer to the onboarding team with a written summary of what was promised and why they bought.',
          'Run two lunch sessions a quarter for restaurant owners, which bring in about a fifth of my new conversations.',
          'Keep the forecast within 10% of the final number most quarters.',
        ],
      },
      {
        company: 'Tablewise Software',
        title: 'Sales Development Representative',
        start: '2019-10',
        end: '2021-06',
        bullets: [
          'Made 70 calls a day and booked an average of 14 qualified meetings a month.',
          'Promoted to account executive after 20 months.',
        ],
      },
      {
        company: 'Cedar Hollow Inn',
        title: 'Front Desk Supervisor',
        start: '2017-05',
        end: '2019-09',
        bullets: [
          'Supervised five front desk staff across two shifts.',
          'Raised direct bookings by calling past guests before the high season.',
        ],
      },
    ],
    education: [
      {
        school: 'Pecan Valley College',
        degree: 'Associate Degree in Hospitality Management',
        start: '2015',
        end: '2017',
      },
    ],
    skills: [
      {
        category: 'General',
        items: ['Salesforce', 'Outreach', 'Prospecting', 'Demos'],
      },
    ],
  },
  posting: `Mid-Market Account Executive — Halyard HR (remote, US)
Sell our HR platform to companies of 100–1,000 people.
Required: 3+ years closing B2B SaaS deals, a record of meeting quota, experience selling to HR or finance leaders, Salesforce.
Preferred: MEDDIC or a similar sales method, experience with deals above $50k a year.`,
  job: {
    title: 'Mid-Market Account Executive',
    company: 'Halyard HR',
    seniority: 'mid-market',
    requirements: [
      {
        id: 'b2b-saas-closing',
        text: '3+ years closing B2B SaaS deals',
        priority: 'must_have',
        keywords: ['B2B SaaS'],
        evidence: 'strong',
      },
      {
        id: 'quota',
        text: 'A record of meeting quota',
        priority: 'must_have',
        keywords: ['quota'],
        evidence: 'strong',
      },
      {
        id: 'hr-finance-buyers',
        text: 'Experience selling to HR or finance leaders',
        priority: 'must_have',
        keywords: ['HR', 'finance leaders'],
        evidence: 'none',
      },
      {
        id: 'salesforce',
        text: 'Salesforce',
        priority: 'must_have',
        keywords: ['Salesforce'],
        evidence: 'strong',
      },
      {
        id: 'meddic',
        text: 'MEDDIC or a similar sales method',
        priority: 'nice_to_have',
        keywords: ['MEDDIC'],
        evidence: 'none',
      },
      {
        id: 'large-deals',
        text: 'Experience with deals above $50k a year',
        priority: 'nice_to_have',
        keywords: ['$50k'],
        evidence: 'partial',
      },
    ],
    role_profile: {
      field: 'B2B sales — mid-market SaaS',
      success_measures: ['quota attainment', 'win rate', 'deal size'],
    },
  },
  answers: [
    {
      requirement_id: 'hr-finance-buyers',
      question: 'When have you sold to HR or finance leaders?',
      answer:
        'For the hotel group the finance director had to sign, so I built the cost case with her. That contract is $180k a year.',
      where: [0],
    },
  ],
  translate_to: 'es',
  keep: ['Salesforce', 'Outreach'],
  incoming: [
    {
      company: 'Tablewise Software',
      title: 'SDR',
      start: '2019-10',
      end: '2021-06',
      bullets: [
        'Averaged 14 qualified meetings booked per month from 70 daily calls.',
      ],
      same_as: 1,
      duplicates: { 0: [1, 0] },
    },
    {
      company: 'Bluebonnet Catering',
      title: 'Event Assistant',
      start: '2016-06',
      end: '2017-04',
      bullets: ['Set up and served at weddings and company events.'],
      same_as: null,
    },
  ],
});

export const marketingManager = benchmarkCase({
  id: 'marketing-manager',
  covers: 'a vague posting that names almost nothing',
  layout: 'standard',
  resume: {
    name: 'Priyanka Osei',
    headline: 'Marketing Specialist',
    contact: { email: 'priyanka.osei@example.com', location: 'Toronto' },
    summary: 'Marketing specialist for consumer brands, strongest in email.',
    experience: [
      {
        company: 'Maple & Moss',
        title: 'Marketing Specialist',
        start: '2020-05',
        end: 'Present',
        bullets: [
          'Plan and send three email campaigns a week to 90,000 subscribers.',
          'Raised the average open rate from 18% to 27% by splitting the list by purchase history.',
          'Brief two freelance designers and approve their work.',
          'Report campaign results to the founders every Monday.',
        ],
      },
      {
        company: 'Northlane Theatre',
        title: 'Communications Assistant',
        start: '2018-01',
        end: '2020-04',
        bullets: [
          'Ran the theatre’s social media accounts and wrote the season brochure.',
          'Organised press nights for 12 productions.',
        ],
      },
    ],
    education: [
      {
        school: 'Humber Ridge College',
        degree: 'Diploma in Public Relations',
        start: '2015',
        end: '2017',
      },
    ],
    skills: [
      {
        category: 'Marketing',
        items: ['Klaviyo', 'Google Analytics', 'Canva'],
      },
    ],
  },
  posting: `Marketing Manager wanted!
We are a fast-growing company with big plans and a fun team. You are creative, organised and not afraid to roll up your sleeves. You will look after our marketing and help us grow. Some marketing experience needed. Competitive salary. Send us your resume and tell us why you are the one!`,
  job: {
    title: 'Marketing Manager',
    company: '',
    seniority: 'manager',
    requirements: [
      {
        id: 'marketing-experience',
        text: 'Some marketing experience',
        priority: 'must_have',
        keywords: ['marketing'],
        evidence: 'strong',
      },
      {
        id: 'organised',
        text: 'Organised',
        priority: 'nice_to_have',
        keywords: ['organised'],
        evidence: 'partial',
      },
      {
        id: 'creative',
        text: 'Creative',
        priority: 'nice_to_have',
        keywords: ['creative'],
        evidence: 'partial',
      },
    ],
    role_profile: { field: 'Marketing', success_measures: [] },
  },
  answers: [
    {
      requirement_id: 'creative',
      question: 'Which campaign idea of yours are you most pleased with?',
      answer:
        'A letter from the founder instead of a Black Friday discount email. It was our best selling email of 2022.',
      where: [0],
    },
  ],
  translate_to: 'fr',
  keep: ['Klaviyo', 'Google Analytics', 'Canva'],
  incoming: [
    {
      company: 'Maple & Moss Inc',
      title: 'Email Marketing Specialist',
      start: '2020-05',
      end: 'Present',
      bullets: [
        'Lifted average open rate from 18% to 27% through segmentation by purchase history.',
      ],
      same_as: 0,
      duplicates: { 0: [0, 1] },
    },
    {
      company: 'Maple & Moss',
      title: 'Marketing Intern',
      start: '2017-06',
      end: '2017-08',
      bullets: ['Packed press samples and answered customer emails.'],
      same_as: null,
    },
  ],
});

export const warehouseSupervisor = benchmarkCase({
  id: 'warehouse-supervisor',
  covers: 'operations, an answer about a job the resume does not list',
  layout: 'compact',
  resume: {
    name: 'Emeka Trujillo',
    headline: 'Warehouse Supervisor',
    contact: { phone: '+1 555 0177', location: 'Reno, NV' },
    summary:
      'Warehouse supervisor with a clean safety record and experience on day and night shifts.',
    experience: [
      {
        company: 'Sierra Parcel Depot',
        title: 'Warehouse Supervisor',
        start: '2019-02',
        end: 'Present',
        bullets: [
          'Lead a shift of 22 people who sort 18,000 parcels a night.',
          'Went 700 days without a lost-time injury by starting each shift with a five-minute walk of the floor.',
          'Schedule staff, approve leave and hold the monthly one-to-ones.',
          'Cut mis-sorted parcels from 2.1% to 0.8% by re-labelling the conveyor lanes.',
        ],
      },
      {
        company: 'Sagebrush Beverages',
        title: 'Forklift Operator',
        start: '2015-03',
        end: '2019-01',
        bullets: [
          'Loaded 30 trucks a day and kept the loading log.',
          'Trained new drivers on the forklift and the pallet racking.',
        ],
      },
    ],
    education: [
      {
        school: 'Truckee High School',
        degree: 'High School Diploma',
        end: '2013',
      },
    ],
    skills: [
      {
        category: 'General',
        items: ['Forklift', 'Shift scheduling', 'Inventory counts'],
      },
    ],
    certifications: ['Forklift Operator Certification', 'OSHA 30'],
  },
  posting: `Operations Manager, Distribution Center (Tahoe Home Goods)
You will run a 200,000 sq ft distribution center with three supervisors reporting to you.
Must have: 5 years supervising warehouse teams; knowledge of OSHA rules; experience with a warehouse management system (WMS); budgeting.
Good to have: Lean or Six Sigma; bilingual in Spanish.`,
  job: {
    title: 'Operations Manager, Distribution Center',
    company: 'Tahoe Home Goods',
    seniority: 'manager',
    requirements: [
      {
        id: 'supervision',
        text: '5 years supervising warehouse teams',
        priority: 'must_have',
        keywords: ['supervising', 'warehouse teams'],
        evidence: 'strong',
      },
      {
        id: 'osha',
        text: 'Knowledge of OSHA rules',
        priority: 'must_have',
        keywords: ['OSHA'],
        evidence: 'strong',
      },
      {
        id: 'wms',
        text: 'Experience with a warehouse management system (WMS)',
        priority: 'must_have',
        keywords: ['WMS', 'warehouse management system'],
        evidence: 'none',
      },
      {
        id: 'budgeting',
        text: 'Budgeting',
        priority: 'must_have',
        keywords: ['budgeting'],
        evidence: 'none',
      },
      {
        id: 'lean',
        text: 'Lean or Six Sigma',
        priority: 'nice_to_have',
        keywords: ['Lean', 'Six Sigma'],
        evidence: 'none',
      },
      {
        id: 'spanish',
        text: 'Bilingual in Spanish',
        priority: 'nice_to_have',
        keywords: ['Spanish', 'bilingual'],
        evidence: 'none',
      },
    ],
    role_profile: {
      field: 'Warehouse operations — distribution',
      success_measures: ['units per hour', 'error rate', 'injury rate'],
    },
  },
  answers: [
    {
      requirement_id: 'wms',
      question: 'Which warehouse system have you worked with day to day?',
      answer:
        'Manhattan, every shift at Sierra. I also set up the user accounts.',
      where: [0],
    },
    {
      requirement_id: 'budgeting',
      question: 'What budgets have you been responsible for?',
      answer:
        'I ran my uncle’s restaurant for a year before all this and did the weekly budget there.',
      where: 'role_not_in_record',
    },
    {
      requirement_id: 'spanish',
      question: 'How do you use Spanish at work?',
      answer: 'I grew up speaking it. Half of my crew speaks Spanish with me.',
      where: 'general',
    },
  ],
  translate_to: 'es',
  keep: ['OSHA 30'],
  incoming: [
    {
      company: 'Sierra Parcel Depot',
      title: 'Night Shift Supervisor',
      start: '2019-02',
      end: 'Present',
      bullets: [
        'Lead a 22-person night shift sorting 18,000 parcels.',
        'Brought new scanners into use without stopping the line.',
      ],
      same_as: 0,
      duplicates: { 0: [0, 0] },
    },
  ],
});
