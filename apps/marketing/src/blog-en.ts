import type { ArticleCopy, ArticleKey } from './blog.js';

/**
 * The English articles.
 *
 * Short, plain and current. Someone arrives with one question, so the first
 * line answers it and the rest earns its place with something specific — a
 * number, a mechanism, an example. Warm rather than clever: this is read by
 * people in the middle of a job search, which is a stressful thing to be doing.
 *
 * Every figure is cited, and 2026 facts are checked against 2026 sources. The
 * hiring rules genuinely changed this year — the EU AI Act's recruitment
 * obligations started on 2 August 2026, and Illinois has required AI disclosure
 * since 1 January — so advice written against 2018 alone is now incomplete.
 */
export const ARTICLE_EN: Record<ArticleKey, ArticleCopy> = {
  'ats-format': {
    title: 'ATS-friendly résumé format: what breaks, and what to do',
    description:
      'Applicant tracking systems do not reject résumés — they index them for search. Here is what columns and tables really do to yours, and the format that comes through clean in 2026.',
    lede: 'Good news first: almost nothing is auto-rejecting your résumé. What can happen is quieter, and easier to fix than you might expect.',
    sections: [
      {
        heading: 'The 75% figure you keep seeing is not real',
        paragraphs: [
          'You have probably read that applicant tracking systems reject 75% of résumés before a person sees them. There is no study behind it. It traces to a 2012 sales pitch from a company selling résumé optimisation, which published no method and closed the next year.',
          'Jobscan sell ATS optimisation for a living, so they have every reason to repeat it. Instead they say plainly that an ATS rarely rejects anyone automatically, and that the 75% claim “is simply not true”.',
          'This is worth knowing, because the myth pushes people toward tricks — white text, hidden keyword blocks — that a human reader sees immediately and reads exactly as they are.',
        ],
      },
      {
        heading: 'What the system actually does',
        paragraphs: [
          'Think of it as a database with a search box. Your file is parsed into fields — name, employers, titles, dates, skills — stored, and later searched by a recruiter.',
          'Nothing there rejects you. What it can do is file you badly. If parsing goes wrong, your experience does not come back in the search that would have found you. You are not turned down; you are simply not there. A rejection sends an email. A parsing failure sends silence.',
        ],
      },
      {
        heading: 'Four things that break parsing',
        paragraphs: [
          'Columns are the big one. A parser reads down the page as a single stream, so it often reads straight across both columns and drops your skills list into the middle of a job description.',
          'Tables and text boxes get read cell by cell, or skipped. Headers and footers are frequently ignored — which is why a phone number in the header can quietly make you uncontactable. Icons and charts carry no text at all.',
          'Creative section names break something subtler. Systems find your experience by looking for the heading “Experience”. “Where I made an impact” is not recognised, and what sits under it may be filed as nothing in particular.',
        ],
      },
      {
        heading: 'The human reader wants the same file',
        paragraphs: [
          'You might expect a parser-friendly résumé to be one a person finds dull. Eye-tracking says otherwise: when Ladders watched recruiters read, the résumés that lost attention were the cluttered, multi-column ones. Simple layouts with clear headings held it.',
          'So you are not choosing between the software and the person. One format suits both.',
        ],
      },
      {
        heading: 'What is new in 2026',
        paragraphs: [
          'AI is now part of most hiring processes: in a 2026 survey of hiring teams, 87% said they use AI in at least one stage of recruitment. That does not mean a machine decides — it means more of the first pass is automated, and clean formatting matters more than it did.',
          'The rules caught up this year. Under the EU AI Act, résumé screening counts as high-risk, with obligations including human oversight and transparency that applied from 2 August 2026. In Illinois, employers have had to tell applicants when AI is used in hiring decisions since 1 January 2026. If you are curious whether AI screened you, it is increasingly reasonable to ask.',
        ],
      },
      {
        heading: 'The format that comes through clean',
        paragraphs: [
          'One column. Standard headings — Experience, Skills, Education. No tables, text boxes, icons or graphics, and nothing in the header or footer. A real PDF from a word processor, not an image.',
          'Then take ten seconds to check it: open your PDF, select all, copy, and paste into a plain text editor. That is roughly what the system sees. If your job titles have collided with your skills, you have found the problem before an employer did.',
        ],
      },
    ],
    outro:
      'Resume Graph produces this format by default — single column, standard headings, no tables or graphics — and you can copy the result out as plain text that survives any parser. That is the same ten-second check above, already passed.',
    sources: [
      {
        title: 'How to Write an ATS Resume That Gets Past the Bots',
        publisher: 'Jobscan',
        url: 'https://www.jobscan.co/blog/ats-resume/',
        year: '2026',
      },
      {
        title: 'AI’s Impact on Hiring in 2026',
        publisher: 'Resume Genius',
        url: 'https://resumegenius.com/blog/ai-impact-on-hiring-2026',
        year: '2026',
      },
      {
        title:
          'Artificial Intelligence and Human Resources in the EU: a 2026 Legal Overview',
        publisher: 'Crowell & Moring',
        url: 'https://www.crowell.com/en/insights/client-alerts/artificial-intelligence-and-human-resources-in-the-eu-a-2026-legal-overview',
        year: '2026',
      },
      {
        title:
          'Illinois Anti-Discrimination Law to Address AI Goes Into Effect on 1 January 2026',
        publisher: 'National Law Review',
        url: 'https://natlawreview.com/article/illinois-anti-discrimination-law-address-ai-goes-effect-1-january-2026',
        year: '2026',
      },
      {
        title: 'Eye-Tracking Study',
        publisher: 'Ladders',
        url: 'https://www.theladders.com/static/images/basicSite/pdfs/TheLadders-EyeTracking-StudyC2.pdf',
        year: '2018',
      },
    ],
  },

  impact: {
    title: 'Write résumé bullets that show impact, not duties',
    description:
      'Why “responsible for” is the weakest phrase on your résumé, the simple structure that replaces it, and how to find a number when the work never came with one.',
    lede: 'Two people can hold the same job and write the same bullet. Only one of them says what changed while they were there.',
    sections: [
      {
        heading: 'Duties describe the job. Outcomes describe you.',
        paragraphs: [
          'Most résumés read like a job description with the person removed: responsible for the payments platform, involved in hiring, worked on reliability. Every one of those would be true of anyone who held the role — including someone who did it badly.',
          'That is the problem. A reader comparing two candidates cannot use a sentence that fits both of them.',
        ],
      },
      {
        heading: 'A structure that works',
        paragraphs: [
          'Action verb, what you did, the tool if it matters, and the result with a number. The verb goes first because that is where the eye lands.',
          '“Responsible for improving reliability” becomes “Cut p99 checkout latency from 840ms to 210ms and raised uptime from 99.2% to 99.95%”. Same work, told properly. The second version shows the size of the system and the scale of the change.',
          'Notice it does not claim more — it claims the same thing precisely. Precision is what reads as senior, and it holds up in the interview, because every number in it is one you can talk about.',
        ],
      },
      {
        heading: 'Show your level with scope, not adjectives',
        paragraphs: [
          '“Senior”, “expert” and “extensive experience” are free to type, so they carry no weight. Scope is not free: team size, users, revenue, requests, latency, uptime, budget, systems migrated.',
          '“Led a 6-engineer payments team through a 3× volume increase” says senior without using the word — and in a way nobody could claim without having done it.',
        ],
      },
      {
        heading: 'When you genuinely have no number',
        paragraphs: [
          'Plenty of good work never came with a metric. Do not invent one. A made-up figure is the most dangerous thing on a résumé, because it is exactly what gets asked about.',
          'Try counting instead: how many people, services, customers, countries, releases? Try before and after — what was true when you arrived, and when you left? Try frequency, or how long something used to take.',
          'If nothing surfaces, write it concretely without a number. “Migrated 14 services to containerised deploys” is strong as it stands. A specific bullet with no statistic beats a vague one with an invented statistic every time.',
        ],
      },
      {
        heading: 'Why specifics matter more in 2026',
        paragraphs: [
          'Hiring teams are aware that applications are AI-assisted, and in a 2026 survey 86% agreed that AI makes verifying a candidate’s authenticity harder. The practical effect is that generic, polished, unverifiable writing has lost value.',
          'What has gained value is detail only you could know. A real number, a real system, a real constraint — those are hard to generate and easy to discuss, which is exactly why they land.',
        ],
      },
    ],
    outro:
      'This is what the questions are for. Resume Graph cannot quantify a bullet you have not quantified for it, so when a posting needs a figure and yours is missing, it asks you — one plain question. If you do not have the number, it writes the strongest specific version it can and leaves the claim unquantified rather than inventing something you would have to defend.',
    sources: [
      {
        title: 'AI’s Impact on Hiring in 2026',
        publisher: 'Resume Genius',
        url: 'https://resumegenius.com/blog/ai-impact-on-hiring-2026',
        year: '2026',
      },
    ],
  },

  keywords: {
    title: 'Résumé keywords: use the words in the job posting',
    description:
      'Why “data pipelines” loses to “ETL” even though they mean the same thing, where keywords actually belong, and why stuffing them backfires.',
    lede: 'Say “data pipelines” to a posting that says “ETL” and you can look like a gap — with exactly the same experience behind you.',
    sections: [
      {
        heading: 'Keywords matter, but not the way you were told',
        paragraphs: [
          'The usual story is that a filter scans for required terms and bins you if too many are missing. That is not really what happens.',
          'What happens is quieter. Jobscan report that 99.7% of recruiters use filters in their system to find candidates. Someone types the two or three terms that define the role and works through the results. A search you do not match is a search you do not appear in — you are not rejected, you are just never seen.',
        ],
      },
      {
        heading: 'Search matches words, not meanings',
        paragraphs: [
          'A recruiter searching “ETL” will not find your “data pipelines”. A person reading both would say they are the same. The search does not read; it matches.',
          'So the posting is telling you what to write. If it says “K8s”, that is the term. If it says “Kubernetes”, use that. If it uses both, use both — “K8s (Kubernetes)” covers either search, reads normally, and only takes one line.',
        ],
      },
      {
        heading: 'Where to put them',
        paragraphs: [
          'A grouped skills list near the top does the direct work: it is where someone looks to confirm a match quickly.',
          'But a list alone is weak evidence. The stronger place is inside your experience, where the skill is doing something: “Migrated 14 services to containerised deploys on Kubernetes” beats the word Kubernetes in a list, because it shows rather than states.',
          'Both is ideal. The list makes you findable; the bullet makes you believable.',
        ],
      },
      {
        heading: 'Why stuffing works against you',
        paragraphs: [
          'It is tempting to add every term you can find. Two things go wrong. A human reads it eventually, and a wall of technologies with no context looks like padding. And matching every search means matching searches you should not — which leads to conversations you are not prepared for.',
          'Skill ratings and years-per-skill bars have the same problem: they take space, parse badly, and a self-scored four out of five tells a reader nothing.',
          'The rule that keeps you safe: only list something you would be happy to be asked about.',
        ],
      },
    ],
    outro:
      'Resume Graph takes the exact terms from the posting rather than guessing, and only uses a skill it can trace to your résumé or your answers. Anything it cannot support is reported back to you as still missing instead of being written in — so every keyword on the page is one you can talk about.',
    sources: [
      {
        title: '500+ Resume Keywords for the ATS',
        publisher: 'Jobscan',
        url: 'https://www.jobscan.co/blog/top-resume-keywords-boost-resume/',
        year: '2026',
      },
    ],
  },

  'six-seconds': {
    title: 'The six-second résumé scan: what recruiters look at first',
    description:
      'Eye-tracking research measured how long recruiters spend on a résumé and the path their attention takes. Here is what that means for the top third of your page.',
    lede: 'The first look at your résumé is not a reading. It is a decision about whether there will be one.',
    sections: [
      {
        heading: 'Six seconds is a measurement, not a saying',
        paragraphs: [
          'Ladders ran eye-tracking on recruiters screening résumés in 2012 and measured about six seconds per document before a keep-or-discard decision. They repeated it in 2018 with better equipment and measured 7.4 seconds.',
          'That is not enough time to read a page. It is about enough to check four things — and which four is the useful part.',
        ],
      },
      {
        heading: 'The path attention takes',
        paragraphs: [
          'The tracking showed a consistent route: current title and employer, then the previous one, then across to the dates to see whether the progression makes sense, then down to education.',
          'Those are four questions in disguise. Do you do this work? Have you done it long enough? Is there anything odd in the timeline? Do you meet the baseline? Your résumé answers them whether or not you meant it to.',
        ],
      },
      {
        heading: 'What belongs in the top third',
        paragraphs: [
          'Anything that answers those questions. Your target title should be visible straight away and should echo the posting — if they are hiring a “Staff Backend Engineer” and your headline says “Software Developer”, you have added a translation step to a six-second process.',
          'If you use a summary, keep it to two or three lines: the target title and your single strongest piece of evidence for it. A summary you could have written before reading the posting is not earning its space.',
          'Put your most relevant role first, with its most relevant bullets first. Reverse chronological order handles this for most people — but if your current job is less relevant than your last one, lead with the bullets that matter.',
        ],
      },
      {
        heading: 'Layout is part of the answer',
        paragraphs: [
          'The same study found cluttered, multi-column résumés lost attention, while simple ones with clear headings kept it. In six seconds, a reader who has to hunt for your job title has spent the whole budget before finding anything.',
          'This is not about design. It is about navigation, and the fix is unglamorous: clear headings, consistent structure, and enough white space to move through easily.',
        ],
      },
      {
        heading: 'What that means for you',
        paragraphs: [
          'If the first pass only covers the top third, an excellent third bullet in your second job may never be read. Completeness does not help. Order does.',
          'That is hard for one general résumé, because the right order changes with every posting. It is the strongest argument for tailoring: not saying different things, but putting the true things in a different order.',
        ],
      },
    ],
    outro:
      'Because Resume Graph works from one posting at a time, it can order for that posting — putting the experience and bullets that answer this role’s questions first. That is the one thing a single résumé sent everywhere can never do.',
    sources: [
      {
        title: 'Eye-Tracking Study',
        publisher: 'Ladders',
        url: 'https://www.theladders.com/static/images/basicSite/pdfs/TheLadders-EyeTracking-StudyC2.pdf',
        year: '2018',
      },
      {
        title:
          'Eye tracking study shows recruiters look at resumes for 7 seconds',
        publisher: 'HR Dive',
        url: 'https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/',
        year: '2018',
      },
    ],
  },

  sections: {
    title: 'Résumé sections: what to include, what to cut, and in what order',
    description:
      'The section order reviewers expect, the parts that are quietly costing you space, and why a creative heading can break how your résumé is filed.',
    lede: 'A reviewer is looking for a shape they recognise. Anything that makes them hunt costs attention you needed for the content.',
    sections: [
      {
        heading: 'The order that works',
        paragraphs: [
          'Contact details. An optional short summary. A grouped skills list. Experience, most recent first. Education. Certifications, if they are relevant.',
          'That is not just tradition — it follows the questions a reviewer asks in order: how do I reach you, what are you, what can you do, where have you done it, what is your baseline.',
          'It matters mechanically too. Systems find your experience by recognising the heading “Experience”. “My journey” is not recognised, and what sits under it may be filed as nothing in particular.',
        ],
      },
      {
        heading: 'The summary is usually the most wasted space',
        paragraphs: [
          'A summary sits in the part of the page that actually gets read — and most are filled with a sentence that could belong to anyone: a results-driven professional with a proven track record in fast-paced environments.',
          'It earns its place only if it is specific to this role. Two or three lines: the title you are going for, and your strongest evidence for it. If you could send it unchanged to a different posting, delete it and start your experience higher up.',
        ],
      },
      {
        heading: 'What to leave out',
        paragraphs: [
          'The objective statement. It tells an employer what you want, in the space where they are deciding whether you are what they want.',
          '“References available on request” — everyone knows, and it spends a line saying nothing.',
          'A photo, date of birth, marital status or full home address. In many markets these create discrimination risk that employers would rather not have on file, and some will set the résumé aside for that reason alone. City and country is plenty.',
          'Skill bars and star ratings. They parse badly, take space, and a self-scored 4/5 tells a reader nothing they can act on.',
        ],
      },
      {
        heading: 'Where education goes',
        paragraphs: [
          'Below experience, once you have some. A recent graduate can lead with it because it is their strongest evidence; a few years later it becomes a box to tick, which is exactly where eye-tracking shows reviewers looking for it.',
          'Keep it short — institution, qualification, year. Coursework and grades stop being relevant quickly, unless your field specifically asks.',
        ],
      },
    ],
    outro:
      'Every résumé Resume Graph writes follows this order, and the summary is rewritten for the specific posting rather than carried over unchanged — which is the only way a summary is ever worth its space.',
  },

  'dates-voice': {
    title: 'Dates, tense and voice: small details that read as care',
    description:
      'Reverse chronological order, unambiguous dates, tense by role, and why “I” does not belong on a résumé. Small rules that add up.',
    lede: 'None of these will win you an interview on their own. Together they are the difference between a document that reads as considered and one that reads as assembled.',
    sections: [
      {
        heading: 'Most recent first, almost always',
        paragraphs: [
          'Reverse chronological order in every section. It is what reviewers expect, and eye-tracking shows them checking your current title before anything else.',
          'The functional or skills-based résumé is sometimes suggested for career changers or gaps. Use it carefully — experienced reviewers know it is often used to obscure a timeline, so it can attract the scrutiny you hoped to avoid. A normal chronology with one honest line about a gap usually goes better.',
        ],
      },
      {
        heading: 'One date format, no ambiguity',
        paragraphs: [
          'Use YYYY-MM, and “Present” for your current role. Keep it identical throughout.',
          'The reason is simple: 03/04/2024 means March in the US and April almost everywhere else, and software cannot tell which. Dates it cannot read become an employment history it cannot sort you by.',
          'Include months, not just years. “2022–2024” could be twenty-four months or thirteen, and a cautious reader assumes the shorter one.',
        ],
      },
      {
        heading: 'Tense follows the role',
        paragraphs: [
          'Present tense for the job you are in, past tense for everything before it. It tells a reader instantly which role is current, and it reads as something written rather than pasted together.',
          'Mixed tense inside one role is the common slip, usually from bullets collected over several years. Nobody consciously notices it; everybody registers it.',
        ],
      },
      {
        heading: 'Skip “I”, lead with the verb',
        paragraphs: [
          'Résumés leave out “I” and “my”. It is not about grammar, it is about space. “I was responsible for leading the migration of our services” takes eleven words to say what “Migrated 14 services” says in three — and the short version starts with the verb, which is what a scanning eye is looking for.',
          'Starting every bullet with an action verb also gives your list a clean left edge, which makes it far easier to skim. That is worth more than it sounds when you have six seconds.',
        ],
      },
    ],
    outro:
      'Resume Graph applies these automatically, which is the right home for rules that are easy to state and easy to forget. Dates are normalised, tense follows the role, and every bullet is rewritten to lead with its verb.',
  },

  length: {
    title: 'How long should a résumé be? What the research found',
    description:
      'One page or two, decided by evidence rather than folklore — including a study of 482 recruiters that contradicts the advice most of us were given.',
    lede: 'Length is not really a formatting decision. It is the clearest evidence of judgement on the page — which is why the one-page rule has outlived the evidence for it.',
    sections: [
      {
        heading: 'What the research found',
        paragraphs: [
          'ResumeGo ran a hiring simulation with 482 recruiters, hiring managers and HR professionals across 7,712 résumé choices. They were 2.3 times as likely to prefer a two-page résumé over a one-page one, and spent about four minutes with it against two and a half.',
          'It held even for entry-level roles, where they were still 1.4 times as likely to prefer two pages. That runs against twenty years of standard advice.',
        ],
      },
      {
        heading: 'Why the one-page rule survives anyway',
        paragraphs: [
          'Because a simulation is not a Tuesday morning. Choosing between two résumés is a different task from working through two hundred applications before lunch, and the six-second first pass is a real constraint a careful comparison does not reproduce.',
          'There is also a catch worth naming: longer is not better because it is longer. It is better when the extra page carries relevant evidence. A second page of padding does not get the same result, and the study did not test that.',
          'So the honest position is not “two pages is right”. It is that a second page is not the liability it is usually made out to be, as long as it earns itself.',
        ],
      },
      {
        heading: 'A rule you can actually use',
        paragraphs: [
          'Resume Graph applies the conservative version: one page under about ten years of experience, two beyond. Given the evidence above, that is arguably a page short for some mid-career candidates, and we would rather say so than pretend the question is settled.',
          'The more useful test is not about pages at all. For every line, ask whether it supports the role you are applying for. If it does not, it is competing with the lines that do. That question has a clear answer when you have a posting in front of you — and none at all when you are writing for nobody in particular.',
        ],
      },
      {
        heading: 'What to cut first',
        paragraphs: [
          'Roles older than about fifteen years, unless they are directly relevant — one line each, or a single “Earlier roles” note.',
          'Duties that repeat across jobs: keep the strongest instance, drop the rest.',
          'Anything you would not want to be interviewed on. Anything that is a duty rather than a result. And the objective statement, the references line and the skill bars, which were never earning their space.',
        ],
      },
    ],
    outro:
      'Tailoring is what makes cutting possible. With a specific posting in hand, “does this support the role” has an answer for every line — which is exactly what a general résumé lacks, and why deciding what to remove is so hard without one.',
    sources: [
      {
        title: 'Settling the Debate: One or Two Page Resumes',
        publisher: 'ResumeGo',
        url: 'https://www.resumego.net/research/one-or-two-page-resumes/',
        year: '2018',
      },
      {
        title: 'Hiring managers prefer candidates with two-page resumes',
        publisher: 'CNBC',
        url: 'https://www.cnbc.com/2018/12/19/resumego-hiring-managers-prefer-candidates-with-two-page-resumes.html',
        year: '2018',
      },
    ],
  },
};
