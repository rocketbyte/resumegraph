import type { ArticleCopy, ArticleKey } from './blog.js';

/**
 * The English articles.
 *
 * Written as articles: a reader arrives from a search with one question, and
 * the first paragraph answers it. Everything after that earns its place by
 * being specific — a number, an example, a mechanism — because the genre this
 * competes with is endless unfalsifiable résumé advice, and the only way out of
 * that genre is to say things that could be wrong.
 *
 * Figures are cited. See `sources` on each article and the test that requires
 * them wherever a percentage or a study appears.
 */
export const ARTICLE_EN: Record<ArticleKey, ArticleCopy> = {
  'ats-format': {
    title: 'ATS-safe résumé format: what actually breaks, and why',
    description:
      'Applicant tracking systems do not reject résumés — they index them for search. Here is what two columns, tables and headers really do to yours, and the format that survives.',
    lede: 'The most repeated fact about applicant tracking systems is not true, and believing it makes people optimise for the wrong thing entirely.',
    sections: [
      {
        heading: 'No, an ATS is not rejecting 75% of résumés',
        paragraphs: [
          'You have seen the figure: 75% of résumés are rejected by an applicant tracking system before a human sees them. It appears in job-search guides, LinkedIn posts and the marketing of most résumé tools. It has no study behind it. It traces to a 2012 sales pitch by a company called Preptel, which sold résumé optimisation, published no methodology, and went out of business the following year. The number simply kept being repeated.',
          'The clearest correction comes from a source with every commercial reason to say the opposite. Jobscan sell ATS optimisation for a living, and they state flatly that an applicant tracking system rarely rejects anyone automatically, and that the claim about 75% “is simply not true”.',
          'This matters because the myth teaches the wrong lesson. If you believe a robot is throwing your résumé away, you start hunting for tricks to defeat it: white text, keyword blocks, hidden characters. All of that is visible to the human who eventually reads the file, and all of it reads as exactly what it is.',
        ],
      },
      {
        heading: 'What an ATS actually does with your file',
        paragraphs: [
          'An applicant tracking system is a database with a search box on it. When you apply, it parses your document into fields — name, contact, employers, titles, dates, skills — stores the result, and waits. Later a recruiter opens it and searches, the way you would search a shared drive.',
          'Nothing in that process rejects you. What it can do is misfile you. Parsing is the weak link, and when parsing goes wrong your experience does not come back in the search that would have found it. You are not turned down; you are absent.',
          'That is the real risk of unusual formatting, and it is quieter and more damaging than rejection. A rejection produces an email. A parsing failure produces silence.',
        ],
      },
      {
        heading: 'The four things that break parsing',
        paragraphs: [
          'Multiple columns are the biggest one. A parser reads a page as a stream. Faced with two columns it will often read straight across both, interleaving your skills list into the middle of a job description, or read one column and stop. Your content is all still there and none of it means anything.',
          'Tables and text boxes fail in the same way and worse: many parsers lift text out of a table cell by cell, or skip the container entirely. A résumé whose entire experience section sits inside an invisible table can arrive as a name and nothing else.',
          'Headers and footers are frequently ignored outright, which is why putting your phone number and email in the header is a good way to be uncontactable. Icons and graphics carry no text at all — a phone icon next to a number tells a parser nothing, and a skills chart tells it nothing twice.',
          'Creative section headings break something subtler. Parsers segment a résumé by looking for conventional headings. “Experience” is recognised. "Where I have made an impact" is not, and everything under it may be filed as uncategorised text.',
        ],
      },
      {
        heading: 'The human reader wants the same document',
        paragraphs: [
          'It would be reasonable to assume that ATS-safe formatting means an ugly résumé that a person will dislike. The eye-tracking evidence says the opposite. When Ladders tracked recruiters reading résumés, the documents that lost attention were the ones with cluttered layouts, little white space and multiple columns. The ones that held attention had simple layouts, clear headings and visible structure.',
          'This is the convenient part of the whole subject: the format that survives the parser is also the format the recruiter prefers. You are not trading one audience against the other.',
        ],
      },
      {
        heading: 'The format that survives',
        paragraphs: [
          'One column. Conventional headings — Experience, Skills, Education. No tables, no text boxes, no icons, no graphics, nothing in the header or footer. Standard fonts. A real PDF exported from a word processor, not an image or a design file.',
          'The test that settles it takes ten seconds: select all in your PDF, copy, and paste into a plain text editor. What you see is roughly what the parser sees. If your job titles have collided with your skills list, or half the page is missing, you have found your problem before an employer did.',
        ],
      },
    ],
    outro:
      'Resume Graph produces this format by construction rather than by review. Every document it writes is a single column with conventional headings and no tables or graphics, and you can copy it out as plain text that survives any parser — which is the same test described above, passed before you send it.',
    sources: [
      {
        title: 'How to Write an ATS Resume That Gets Past the Bots',
        publisher: 'Jobscan',
        url: 'https://www.jobscan.co/blog/ats-resume/',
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
    title: 'How to write résumé bullets that show impact, not duties',
    description:
      'Why "responsible for" is the weakest phrase on your résumé, the structure that replaces it, and how to quantify work that never came with a number.',
    lede: 'Two people can hold the same job title and write the same bullet point. Only one of them says what changed while they held it.',
    sections: [
      {
        heading: 'Duties describe the job. Outcomes describe you.',
        paragraphs: [
          'Read almost any résumé and you find a job description with the person removed: responsible for the payments platform, involved in hiring, worked on system reliability. Every one of those sentences would be true of anyone who held the role, including someone who did it badly.',
          'That is the whole problem with duty-shaped bullets. A recruiter comparing two candidates cannot use them, because they do not distinguish. The bullets that distinguish are the ones that say what was different afterwards.',
        ],
      },
      {
        heading: 'The structure that works',
        paragraphs: [
          'Action verb, what you did, the tool if it matters, and the outcome with a number attached. In that order, because the verb is what a scanning eye lands on first.',
          '"Responsible for improving system reliability" becomes "Cut p99 checkout latency from 840ms to 210ms and raised uptime from 99.2% to 99.95% across two quarters". Same work. The second version tells a reader the size of the system, the kind of problem, and the scale of the improvement — none of which the first version contains.',
          'Note what the strong version is not doing: it is not claiming more. It is claiming the same thing precisely. Precision is what reads as senior, and it is also what survives an interview, because every number in it is one you can talk about for ten minutes.',
        ],
      },
      {
        heading: 'Show seniority with scope, not adjectives',
        paragraphs: [
          'The words "senior", "expert", "seasoned" and "extensive experience" are free. Anyone can type them, so they carry no information and reviewers discount them entirely.',
          'Scope is not free. Team size, number of users, revenue touched, request volume, latency, uptime, budget, number of systems migrated — these are all facts that only someone who did the work would know, and they place you on a scale a reader can compare.',
          '"Led a 6-engineer payments team through a 3x volume increase" says senior without using the word, and it says it in a way that cannot be claimed by someone who has not done it.',
        ],
      },
      {
        heading: 'What to do when you have no number',
        paragraphs: [
          'Plenty of real work never came with a metric attached. The answer is not to invent one — a fabricated figure is the single most dangerous thing you can put on a résumé, because it will be asked about — but you almost always have more than you think.',
          'Try counting instead of measuring. How many people, teams, services, countries, customers, or releases? Try before and after: what was true when you arrived, what was true when you left? Try frequency: daily, weekly, per release. Try duration: how long something took before, how long after.',
          'If none of that produces anything, write the bullet with concrete specifics and no number. "Migrated 14 services to containerised deploys" is strong without a percentage. A vague bullet with a made-up statistic is far worse than a specific bullet without one.',
        ],
      },
      {
        heading: 'The phrases that make writing look generated',
        paragraphs: [
          'Certain words have been so thoroughly consumed by AI writing tools and résumé templates that they now signal the opposite of effort: leveraged, spearheaded, cutting-edge, passionate about, results-driven, dynamic team player.',
          'They were never informative — "leveraged" is just "used" wearing a suit — but they used to be merely empty. Now they read as a document nobody wrote, which is a much more expensive impression to make in 2026 than it was five years ago.',
        ],
      },
    ],
    outro:
      'This is the part of a rewrite that questions exist to make possible. Resume Graph cannot quantify a bullet you have not quantified for it — so where a figure is missing and the posting needs one, it asks you, in one plain question. Where you do not have a number, it writes the strongest specific version it can and leaves the claim unquantified rather than inventing a figure you would then have to defend.',
  },

  keywords: {
    title: 'Résumé keywords: use the posting’s words, not your own',
    description:
      'Why "data pipelines" loses to "ETL" even when they mean the same thing, how recruiter search actually works, and how to use keywords without stuffing.',
    lede: 'Say “data pipelines” to a posting that says “ETL” and you read as a gap — with exactly the same experience behind you.',
    sections: [
      {
        heading: 'Keywords matter, but not for the reason you were told',
        paragraphs: [
          'The usual story is that a filter scans your résumé for required terms and bins it if too many are missing. That is not what happens. Almost nothing auto-rejects you for a missing keyword.',
          'What happens is quieter. Jobscan report that 99.7% of recruiters use filters in their applicant tracking system to find candidates. A recruiter opens the system, types the two or three terms that define the role, and works through what comes back. A search you do not match is a search you do not appear in.',
          'You are not turned down. You are never surfaced. The distinction matters because it changes what you are optimising for: not passing a test, but being findable.',
        ],
      },
      {
        heading: 'Search matches strings, not meanings',
        paragraphs: [
          'A recruiter searching for "ETL" does not get your "data pipelines" result. A person reading both would say they are the same thing. The search index does not read; it matches.',
          'This is why the exact surface form the posting uses is worth more than the better synonym. If the posting says "K8s", the posting is telling you what the recruiter will type. If it says "Kubernetes", that is the string. If different parts of the posting use both, use both.',
          'The clean way to cover an acronym and its expansion is to write it once as "K8s (Kubernetes)". You match either search, you have said it once, and it reads as normal writing rather than as a list of things you have crammed in.',
        ],
      },
      {
        heading: 'Where the keywords should live',
        paragraphs: [
          'A grouped skills list near the top does the direct work: it is where a reader looks to confirm a match quickly, and where the terms sit in plain form.',
          'But a skills list alone is weak evidence. The stronger placement is inside the experience bullets, in a sentence that shows the skill doing something: "Migrated 14 services to containerised deploys on Kubernetes" is worth more than the word Kubernetes in a list, because it demonstrates rather than asserts.',
          'Ideally both. The list makes you findable; the bullet makes you credible.',
        ],
      },
      {
        heading: 'Why stuffing backfires',
        paragraphs: [
          'Since search matches strings, it is tempting to add every term you can find. Two things go wrong. The keyword block is read by a human eventually, and a wall of technologies with no context reads as padding. And a résumé that matches every search is a résumé that matches searches it should not — which produces conversations you are not prepared for.',
          'Skills ratings and years-per-skill bars have the same problem in a different shape. They occupy space, they parse badly, and reviewers largely ignore them because a self-assessed four-out-of-five means nothing.',
          'The harder rule underneath all of this: only list a skill you could be asked about. A keyword you cannot support is not an advantage, it is a scheduled embarrassment.',
        ],
      },
    ],
    outro:
      'Resume Graph takes the surface forms out of the posting itself rather than guessing at them, and it will only use a skill it can ground in your résumé or in your answers. A requirement it cannot support from those two sources is reported to you as unmet rather than written in — so the keywords on the finished document are ones you can talk about.',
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
    title: 'The six-second résumé scan: what recruiters actually look at',
    description:
      'Eye-tracking research measured how long recruiters spend on a résumé and the exact path their attention takes. What that means for the top third of your page.',
    lede: 'The first pass over your résumé is not a reading. It is a decision about whether there will be one.',
    sections: [
      {
        heading: 'Six seconds is a measurement, not a figure of speech',
        paragraphs: [
          'In 2012, Ladders ran eye-tracking software on recruiters while they screened résumés and measured an average of about six seconds per document before a keep-or-discard decision. They repeated the study in 2018 with better instrumentation and measured 7.4 seconds.',
          'Six or seven seconds is not enough to read a page of text. It is roughly enough to check four or five things. Which four or five is the useful part of the finding.',
        ],
      },
      {
        heading: 'The path attention takes',
        paragraphs: [
          'The tracking showed a consistent route. Attention went first to the current job title and employer. Then to the previous title and employer. Then across to the dates, to check whether the progression made sense. Then down to education. Only after that did anything resembling reading begin, and only for the résumés that survived.',
          'That path is a series of questions: does this person do the thing we are hiring for, have they been doing it for long enough, is there a gap or a pattern I should worry about, do they meet the baseline. Your résumé is answering those four questions whether or not you designed it to.',
        ],
      },
      {
        heading: 'What belongs in the top third',
        paragraphs: [
          'Everything that answers those questions. Your target title should be visible immediately and should mirror the language of the posting — if they are hiring a "Staff Backend Engineer" and your headline says "Software Developer", you have added a translation step to a six-second process.',
          'A summary, if you use one, should be two or three lines that name the target title and the single strongest piece of evidence you have for it. A summary that could have been written before you read the posting is wasting the most valuable space on the page.',
          'And the most relevant role should be first with its most relevant bullets first inside it. Reverse chronological order handles this for most people, but not all: if your current job is less relevant than the one before it, front-load the bullets that matter rather than leading with your newest but least applicable work.',
        ],
      },
      {
        heading: 'Why formatting is part of the answer',
        paragraphs: [
          'The same study found that résumés with cluttered layouts, little white space and multiple columns lost attention, while simple layouts with clear headings held it. In a six-second scan, a reader who has to hunt for your job title has spent the budget before finding anything.',
          'This is not a design problem. It is a navigation problem, and the fix is boring: clear headings, consistent structure, and enough white space that the eye can find the next thing without effort.',
        ],
      },
      {
        heading: 'The uncomfortable implication',
        paragraphs: [
          'If the first pass only reads the top third, then a genuinely excellent third bullet in your second job may never be read at all. Completeness does not help you. Ordering does.',
          'That is difficult for a single general-purpose résumé, because the right ordering is different for every posting. It is the strongest argument there is for tailoring: not to say different things, but to put the true things in a different order.',
        ],
      },
    ],
    outro:
      'Because Resume Graph works against one posting at a time, it can order for that posting — front-loading the experience and the bullets that answer this role’s questions first. That is the one thing a single résumé sent everywhere can never do, however good it is.',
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
      'The conventional section order recruiters expect, the sections that are actively costing you space, and why a creative heading can break how your résumé is filed.',
    lede: 'A reviewer is looking for a shape they recognise. Anything that makes them hunt spends attention you needed for the content.',
    sections: [
      {
        heading: 'The order that works, and why it is that order',
        paragraphs: [
          'Contact details. An optional headline or short summary. A grouped skills list. Experience in reverse chronological order. Education. Certifications, if you have relevant ones.',
          'This is not arbitrary tradition. It is roughly the order of the questions a reviewer asks: can I reach you, what are you, what can you do, where have you done it, what is your baseline. Each section answers the next question in sequence, which is why departing from it costs more than it looks like it should.',
          'It also matters mechanically. Applicant tracking systems segment a résumé by recognising conventional headings. “Experience” is recognised; “My Journey” is not, and everything beneath it may be filed as uncategorised text.',
        ],
      },
      {
        heading: 'The summary is the most wasted space on most résumés',
        paragraphs: [
          'A summary sits in the most valuable position on the page — the part that gets read in the first pass — and most of them are filled with a sentence that could belong to anyone: a results-driven professional with a proven track record of delivering value in fast-paced environments.',
          'A summary earns its place only if it is specific to the role you are applying for. Two or three lines: the target title, and the strongest evidence you have for it. If you could send the same summary to a different posting without editing it, it is not doing the job, and you would be better off deleting it and starting the experience section higher up the page.',
        ],
      },
      {
        heading: 'What to leave out',
        paragraphs: [
          'An objective statement. These tell an employer what you want, in the space where they are deciding whether you are what they want. The posting already established what the job is.',
          '"References available on request." Everyone knows. It uses a line to say nothing.',
          'A photograph, your date of birth, marital status, nationality or full home address. In many markets these introduce discrimination risk that employers actively do not want on file, and several large employers will discard a résumé containing a photo for that reason alone. A city and country is enough location.',
          'Skills bars, star ratings and percentage proficiencies. They parse badly, they take space, and a self-assessed 4/5 in Python conveys nothing a reader can act on.',
        ],
      },
      {
        heading: 'Where education goes',
        paragraphs: [
          'Below experience, once you have any. A recent graduate can reasonably put education first because it is the strongest thing they have; three years later it stops being that and starts being a formality that a reviewer checks at the end, which is exactly where the eye-tracking data shows them looking for it.',
          'Keep it short: institution, qualification, year. Coursework, modules and grades stop being relevant almost immediately unless you are applying in a field that specifically asks for them.',
        ],
      },
    ],
    outro:
      'Every résumé Resume Graph writes follows this order, and the summary is rewritten against the specific posting rather than carried across unchanged — which is the only way a summary is ever worth the space it takes.',
  },

  'dates-voice': {
    title: 'Résumé dates, tense and voice: the details that read as care',
    description:
      'Reverse chronological order, unambiguous dates, tense by role, and why the word "I" does not belong on a résumé. Small rules, compounding effect.',
    lede: 'None of these will win you an interview on their own. Together they are the difference between a document that reads as considered and one that reads as assembled.',
    sections: [
      {
        heading: 'Reverse chronological, almost always',
        paragraphs: [
          'Most recent role first, in every section. Recruiters expect it, eye-tracking shows them checking your current title before anything else, and any other order makes them work out what they are looking at.',
          'The functional or skills-based résumé — grouping achievements by theme instead of by job — is sometimes recommended for career changers or people with gaps. Use it with caution. Experienced reviewers know it is most often used to obscure a chronology, so it can attract exactly the scrutiny it was meant to avoid. A chronological résumé with a short honest line about a gap usually fares better.',
        ],
      },
      {
        heading: 'One date format, unambiguous',
        paragraphs: [
          'Use YYYY-MM, and "Present" for the role you are still in. Keep it identical everywhere on the page.',
          'The reason is that 03/04/2024 means March in the United States and April almost everywhere else, and a parser has no way to resolve it. An unparseable date can turn into an unparseable employment history, and an employment history a system cannot read is one it cannot sort you into a search by.',
          'Include months, not just years. "2022–2024" could be twenty-four months or thirteen, and a reviewer will assume the shorter reading when they are being cautious.',
        ],
      },
      {
        heading: 'Tense by role',
        paragraphs: [
          'Present tense for the job you are in now, past tense for everything before it. It is a small signal and it does two things: it tells a reader instantly which role is current, and it reads as a document that was written rather than pasted together.',
          'Mixed tense within a single role is the common error, usually because bullets were copied from different places over several years. It is the kind of detail nobody consciously notices and everybody unconsciously registers.',
        ],
      },
      {
        heading: 'No first person, verb first',
        paragraphs: [
          'Résumé convention omits "I" and "my". It is not a rule about grammar; it is a rule about density. "I was responsible for leading the migration of our services" is eleven words to say what "Migrated 14 services" says in three, and the three-word version starts with the verb — which is the word a scanning eye is looking for.',
          'Starting every bullet with a strong action verb also produces a visually consistent left edge, which makes the list scannable at a glance. That is worth more than it sounds when a reader is giving you six seconds.',
        ],
      },
    ],
    outro:
      'Resume Graph applies these mechanically, which is the right place for a rule that is easy to state and easy to forget. Dates are normalised, tense follows the role, and every bullet is rewritten to lead with its verb.',
  },

  length: {
    title: 'How long should a résumé be? What the research actually found',
    description:
      'One page or two, decided by evidence rather than folklore — including a study of 482 recruiters that contradicts the advice most people are given.',
    lede: 'Length is not a formatting decision. It is the most visible evidence of judgement on the page — which is why the one-page rule has survived long past the point where the evidence supported it.',
    sections: [
      {
        heading: 'What the research found',
        paragraphs: [
          'ResumeGo ran a hiring simulation with 482 recruiters, hiring managers and HR professionals, across 7,712 résumé choices. Participants were 2.3 times as likely to prefer a two-page résumé over a one-page one. They also spent noticeably longer with them: about four minutes on a two-page résumé against two and a half on a one-pager.',
          'The finding held even where you would least expect it. For entry-level roles, participants were still 1.4 times as likely to prefer two pages.',
          'That is a genuinely surprising result, and it runs against the advice most job seekers have been given for twenty years.',
        ],
      },
      {
        heading: 'Why the one-page rule persists anyway',
        paragraphs: [
          'Because a simulation is not a Tuesday morning. Asking a recruiter to choose between two résumés is a different task from triaging two hundred applications before lunch, and the six-second first pass is a real constraint that a considered comparison does not reproduce.',
          'There is also a selection effect worth naming. Longer résumés are not better because they are longer; they are better when the extra page contains relevant evidence. A second page of the same padding does not produce the same result, and the study did not test that.',
          'So the honest position is not "two pages is correct". It is that a second page is not the liability it is usually described as, provided it earns itself.',
        ],
      },
      {
        heading: 'A rule you can actually apply',
        paragraphs: [
          'The rule Resume Graph applies is the conservative one: one page under roughly ten years of experience, two beyond it. Given the evidence above, that is arguably a page short for some mid-career candidates, and we would rather say so than pretend the question is settled.',
          'The more useful test is not about page count at all. For every line on the page, ask whether it supports the role you are applying for. If it does not, it is competing with the lines that do. That question has a clear answer when you have a specific posting in front of you, and no answer at all when you are writing a general résumé for nobody in particular.',
        ],
      },
      {
        heading: 'What to cut first',
        paragraphs: [
          'Roles more than about fifteen years old, unless they are directly relevant — a line each, or a single "Earlier roles" summary.',
          'Duties that repeat across jobs. If three roles all say you managed stakeholders, keep the strongest instance and delete the rest.',
          'Technologies you would not want to be interviewed on. Anything that is a duty rather than an outcome. And the objective statement, the references line, and the skills bars, which were never earning their space.',
        ],
      },
    ],
    outro:
      'Tailoring is what makes the cut decidable. With a specific posting in hand, "does this support the target role" has an answer for every line — which is exactly what a general-purpose résumé lacks, and why deciding what to remove is so much harder without one.',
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
