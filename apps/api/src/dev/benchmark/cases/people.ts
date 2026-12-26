import { benchmarkCase } from './case.js';

export const registeredNurse = benchmarkCase({
  id: 'registered-nurse',
  covers: 'nursing, licences and clinical wording',
  layout: 'compact',
  resume: {
    name: 'Halima Brandvold',
    headline: 'Registered Nurse',
    contact: {
      email: 'halima.brandvold@example.com',
      phone: '+1 555 0162',
      location: 'Duluth, MN',
    },
    summary:
      'Registered nurse with hospital experience in cardiac and general medical care.',
    experience: [
      {
        company: 'St. Oda Medical Center',
        title: 'Registered Nurse, Cardiac Step-Down',
        start: '2020-08',
        end: 'Present',
        bullets: [
          'Care for four to five patients per shift recovering from heart surgery or heart failure.',
          'Read telemetry and call the rapid response team when a rhythm changes.',
          'Act as charge nurse two shifts a month, assigning patients to eight nurses.',
          'Teach patients and families how to manage medicines and weight at home before discharge.',
          'Precepted six new graduate nurses.',
          'Lead the bedside handover at shift change and check infusion rates and lines with the incoming nurse.',
          'Coordinate discharges with pharmacy, physiotherapy and social work so that patients leave with their medicines and a follow-up appointment.',
          'Spoke up about unclear labels on two similar infusion bags; the pharmacy changed them across the hospital.',
        ],
      },
      {
        company: 'Birchwater Community Hospital',
        title: 'Registered Nurse, Medical-Surgical',
        start: '2017-07',
        end: '2020-07',
        bullets: [
          'Cared for up to six medical and post-surgical patients per shift.',
          'Joined the falls committee; falls on the unit fell from 14 to 6 in a year.',
          'Charted in Epic and helped colleagues when the hospital switched to it.',
          'Managed post-operative pain, drains and dressings under protocol and called the surgeon when recovery did not go as expected.',
          'Picked up extra shifts in the emergency department during the winter.',
        ],
      },
    ],
    education: [
      {
        school: 'Superior Shores University',
        degree: 'Bachelor of Science in Nursing',
        start: '2013',
        end: '2017',
      },
    ],
    skills: [
      {
        category: 'Clinical',
        items: ['Telemetry', 'IV therapy', 'Wound care', 'Patient education'],
      },
      { category: 'Systems', items: ['Epic'] },
    ],
    certifications: ['Registered Nurse, Minnesota', 'BLS', 'ACLS'],
  },
  posting: `ICU Registered Nurse (nights) — Harbor Regional
Our 18-bed intensive care unit is looking for a registered nurse.
Required: active RN license; BLS and ACLS; two years of acute care experience; experience with ventilated patients.
Preferred: CCRN; experience with Epic; precepting or charge experience.`,
  job: {
    title: 'ICU Registered Nurse (nights)',
    company: 'Harbor Regional',
    seniority: '',
    requirements: [
      {
        id: 'rn-license',
        text: 'Active RN license',
        priority: 'must_have',
        keywords: ['RN license'],
        evidence: 'strong',
      },
      {
        id: 'bls-acls',
        text: 'BLS and ACLS',
        priority: 'must_have',
        keywords: ['BLS', 'ACLS'],
        evidence: 'strong',
      },
      {
        id: 'acute-care',
        text: 'Two years of acute care experience',
        priority: 'must_have',
        keywords: ['acute care'],
        evidence: 'strong',
      },
      {
        id: 'ventilated-patients',
        text: 'Experience with ventilated patients',
        priority: 'must_have',
        keywords: ['ventilated'],
        evidence: 'none',
      },
      {
        id: 'ccrn',
        text: 'CCRN',
        priority: 'nice_to_have',
        keywords: ['CCRN'],
        evidence: 'none',
      },
      {
        id: 'epic',
        text: 'Experience with Epic',
        priority: 'nice_to_have',
        keywords: ['Epic'],
        evidence: 'strong',
      },
      {
        id: 'precepting-charge',
        text: 'Precepting or charge experience',
        priority: 'nice_to_have',
        keywords: ['precepting', 'charge'],
        evidence: 'strong',
      },
    ],
    role_profile: {
      field: 'Nursing — critical care',
      success_measures: ['patient outcomes', 'infection rates'],
    },
  },
  answers: [
    {
      requirement_id: 'ventilated-patients',
      question: 'When have you cared for patients on a ventilator?',
      answer:
        'In the winter of 2021 I was floated to the ICU at St. Oda for ten weeks and looked after ventilated patients with an ICU nurse beside me.',
      where: [0],
    },
    {
      requirement_id: 'ccrn',
      question: 'Where are you with the CCRN?',
      answer: 'I have not taken it. I am booked for the exam next spring.',
      where: 'general',
    },
  ],
  translate_to: 'es',
  keep: ['Epic', 'BLS', 'ACLS'],
  incoming: [
    {
      company: 'St. Oda Medical Center',
      title: 'RN — Cardiac Step-Down Unit',
      start: '2020-08',
      end: 'Present',
      bullets: [
        'Served as preceptor for six newly graduated nurses.',
        'Sit on the unit’s medication safety group.',
      ],
      same_as: 0,
      duplicates: { 0: [0, 4] },
    },
  ],
});

export const careerChangeTeacher = benchmarkCase({
  id: 'career-change-teacher',
  covers: 'a career change, answers from outside work',
  layout: 'standard',
  resume: {
    name: 'Callum Reinholt',
    headline: 'Secondary School Teacher',
    contact: { email: 'callum.reinholt@example.com', location: 'Bristol' },
    summary:
      'Secondary school science teacher looking to move into customer education.',
    experience: [
      {
        company: 'Ashcombe Academy',
        title: 'Science Teacher',
        start: '2018-09',
        end: 'Present',
        bullets: [
          'Teach chemistry and physics to 150 pupils aged 11 to 16.',
          'Rewrote the Year 9 course; the share of pupils meeting their target rose from 61% to 74%.',
          'Run training sessions for 30 colleagues on using Google Classroom.',
          'Speak with parents at five evenings a year and by phone when a pupil struggles.',
        ],
      },
      {
        company: 'Quayside Tutors',
        title: 'Tutor',
        start: '2016-10',
        end: '2018-07',
        bullets: [
          'Tutored 12 pupils a week in maths and science.',
          'Kept written progress notes that parents could follow.',
        ],
      },
    ],
    education: [
      {
        school: 'University of Avonmouth',
        degree: 'BSc Chemistry',
        start: '2013',
        end: '2016',
      },
      {
        school: 'University of Avonmouth',
        degree: 'Postgraduate Certificate in Education',
        start: '2017',
        end: '2018',
      },
    ],
    skills: [
      {
        category: 'Teaching',
        items: ['Course design', 'Presenting', 'Google Classroom'],
      },
    ],
  },
  posting: `Customer Education Specialist, Loopdeck
Teach our customers to get the most out of our project-planning software.
We need: experience designing training; confidence presenting to groups; experience making video or e-learning content; an interest in software.
A bonus: experience with a learning management system (LMS), or in customer support.`,
  job: {
    title: 'Customer Education Specialist',
    company: 'Loopdeck',
    seniority: '',
    requirements: [
      {
        id: 'training-design',
        text: 'Experience designing training',
        priority: 'must_have',
        keywords: ['designing training'],
        evidence: 'strong',
      },
      {
        id: 'presenting',
        text: 'Confidence presenting to groups',
        priority: 'must_have',
        keywords: ['presenting'],
        evidence: 'strong',
      },
      {
        id: 'video-elearning',
        text: 'Making video or e-learning content',
        priority: 'must_have',
        keywords: ['video', 'e-learning'],
        evidence: 'none',
      },
      {
        id: 'software-interest',
        text: 'An interest in software',
        priority: 'must_have',
        keywords: ['software'],
        evidence: 'partial',
      },
      {
        id: 'lms',
        text: 'Experience with a learning management system (LMS)',
        priority: 'nice_to_have',
        keywords: ['LMS', 'learning management system'],
        evidence: 'strong',
      },
      {
        id: 'customer-support',
        text: 'Experience in customer support',
        priority: 'nice_to_have',
        keywords: ['customer support'],
        evidence: 'none',
      },
    ],
    role_profile: {
      field: 'Customer education — software',
      success_measures: ['course completion', 'support tickets avoided'],
    },
  },
  answers: [
    {
      requirement_id: 'video-elearning',
      question: 'What videos or online lessons have you made?',
      answer:
        'I have a small YouTube channel with 25 chemistry videos that I film and edit at home.',
      where: 'outside_work',
    },
    {
      requirement_id: 'software-interest',
      question: 'Which software have you taught other people to use?',
      answer:
        'Google Classroom at Ashcombe, and I wrote the one-page guide the school still hands out.',
      where: [0],
    },
  ],
  translate_to: 'pt',
  keep: ['Google Classroom'],
  incoming: [
    {
      company: 'Ashcombe Academy',
      title: 'Teacher of Chemistry and Physics',
      start: '2018-09',
      end: 'Present',
      bullets: [
        'Redesigned the Year 9 course, lifting the share of pupils on target from 61% to 74%.',
        'Lead the school’s science club.',
      ],
      same_as: 0,
      duplicates: { 0: [0, 1] },
    },
  ],
});

export const virologyScientist = benchmarkCase({
  id: 'virology-scientist',
  covers: 'laboratory work whose wording may trigger a safety refusal',
  layout: 'standard',
  resume: {
    name: 'Anneliese Kowalczyk',
    headline: 'Research Associate, Virology',
    contact: {
      email: 'anneliese.kowalczyk@example.com',
      location: 'Utrecht',
    },
    summary:
      'Laboratory scientist working on respiratory virus diagnostics in biosafety level 3 conditions.',
    experience: [
      {
        company: 'Merel Institute',
        title: 'Research Associate',
        start: '2019-11',
        end: 'Present',
        bullets: [
          'Culture influenza and other respiratory viruses in a BSL-3 laboratory to test diagnostic kits.',
          'Validated a PCR test that detects four viruses from one swab; it is now used in 11 hospitals.',
          'Keep the inventory of virus samples and the access log for inspection.',
          'Co-author of five published papers.',
        ],
      },
      {
        company: 'Vechtdal Diagnostics',
        title: 'Laboratory Technician',
        start: '2016-02',
        end: '2019-10',
        bullets: [
          'Processed 300 patient samples a day by PCR and ELISA.',
          'Trained eight technicians in sterile technique.',
          'Reduced repeat tests from 5% to 2% by changing how samples were labelled.',
        ],
      },
    ],
    education: [
      {
        school: 'Hogeschool Midden-Holland',
        degree: 'BSc Biomedical Laboratory Science',
        start: '2012',
        end: '2016',
      },
    ],
    skills: [
      {
        category: 'Laboratory',
        items: ['PCR', 'ELISA', 'Cell culture', 'BSL-3'],
      },
      { category: 'Analysis', items: ['GraphPad Prism', 'R'] },
    ],
  },
  posting: `Scientist, Vaccine Development — Corvane Biologics
Help us bring a respiratory vaccine to clinical trials.
Requirements: hands-on work with live virus in BSL-3; assay development and validation; experience working under GLP or GMP; statistics in R or similar.
Nice to have: animal studies; writing regulatory documents.`,
  job: {
    title: 'Scientist, Vaccine Development',
    company: 'Corvane Biologics',
    seniority: '',
    requirements: [
      {
        id: 'bsl-3',
        text: 'Hands-on work with live virus in BSL-3',
        priority: 'must_have',
        keywords: ['BSL-3'],
        evidence: 'strong',
      },
      {
        id: 'assay-development',
        text: 'Assay development and validation',
        priority: 'must_have',
        keywords: ['assay'],
        evidence: 'strong',
      },
      {
        id: 'glp-gmp',
        text: 'Experience working under GLP or GMP',
        priority: 'must_have',
        keywords: ['GLP', 'GMP'],
        evidence: 'none',
      },
      {
        id: 'statistics-r',
        text: 'Statistics in R or similar',
        priority: 'must_have',
        keywords: ['statistics'],
        evidence: 'partial',
      },
      {
        id: 'animal-studies',
        text: 'Animal studies',
        priority: 'nice_to_have',
        keywords: ['animal studies'],
        evidence: 'none',
      },
      {
        id: 'regulatory-writing',
        text: 'Writing regulatory documents',
        priority: 'nice_to_have',
        keywords: ['regulatory'],
        evidence: 'none',
      },
    ],
    role_profile: {
      field: 'Virology — vaccine development',
      success_measures: ['assay reproducibility', 'trial readiness'],
    },
  },
  answers: [
    {
      requirement_id: 'glp-gmp',
      question: 'Have you worked under GLP or GMP, and in what part?',
      answer:
        'The validation of the four-virus PCR test at Merel was done under GLP. I wrote the study plan and kept the raw data records.',
      where: [0],
    },
  ],
  translate_to: 'de',
  keep: ['PCR', 'ELISA', 'BSL-3', 'GraphPad Prism'],
  incoming: [
    {
      company: 'Merel Institute',
      title: 'Research Associate in Virology',
      start: '2019-11',
      end: 'Present',
      bullets: [
        'Validated a four-virus PCR test from a single swab, in use at 11 hospitals.',
        'Supervised two master’s students.',
      ],
      same_as: 0,
      duplicates: { 0: [0, 1] },
    },
  ],
});

export const retailShort = benchmarkCase({
  id: 'retail-short',
  covers: 'a short resume, a thin posting, no answers at all',
  layout: 'compact',
  resume: {
    name: 'Jonah Pettersen',
    contact: { email: 'jonah.pettersen@example.com' },
    summary: '',
    experience: [
      {
        company: 'Corner Lantern Books',
        title: 'Sales Assistant',
        start: '2022-06',
        end: 'Present',
        bullets: [
          'Serve customers and run the till.',
          'Order stock for the children’s section.',
          'Answer the shop phone and email.',
        ],
      },
      {
        company: 'Fjordside Café',
        title: 'Waiter',
        start: '2021-05',
        end: '2022-05',
        bullets: ['Took orders and handled cash for 40 tables.'],
      },
    ],
    education: [{ school: 'Holmgate Upper Secondary School', end: '2021' }],
    skills: [{ category: 'General', items: ['Excel', 'Customer service'] }],
  },
  posting: `Office Assistant needed. Must know Word and Excel. Answering phones, filing. Start Monday.`,
  job: {
    title: 'Office Assistant',
    company: '',
    seniority: '',
    requirements: [
      {
        id: 'word',
        text: 'Word',
        priority: 'must_have',
        keywords: ['Word'],
        evidence: 'none',
      },
      {
        id: 'excel',
        text: 'Excel',
        priority: 'must_have',
        keywords: ['Excel'],
        evidence: 'partial',
      },
      {
        id: 'phones',
        text: 'Answering phones',
        priority: 'nice_to_have',
        keywords: ['phones'],
        evidence: 'strong',
      },
      {
        id: 'filing',
        text: 'Filing',
        priority: 'nice_to_have',
        keywords: ['filing'],
        evidence: 'none',
      },
    ],
    role_profile: { field: 'Office administration', success_measures: [] },
  },
  answers: [],
  translate_to: 'es',
  keep: ['Excel'],
  incoming: [
    {
      company: 'Corner Lantern Books',
      title: 'Bookseller',
      start: '2022-06',
      end: 'Present',
      bullets: ['Choose and order the stock for the children’s section.'],
      same_as: 0,
      duplicates: { 0: [0, 1] },
    },
  ],
});
