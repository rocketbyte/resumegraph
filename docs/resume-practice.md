# What recruiters respond to

The evidence behind the resume rules in `libs/core/src/lib/knowledge-base.ts`. Collected on 2026-12-26
from search summaries of the sources below; the full papers and pages were not read. Most resume
advice is opinion, often from companies that sell resume tools, so each point says how strong it is.

| Practice                                                                 | Evidence                                                                                                                                                                    | Strength                             |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Clear writing without errors gets people hired                           | [Field experiment with nearly half a million jobseekers](https://www.nber.org/papers/w30886): writing help led to 8% more hires                                             | strong: randomized                   |
| Simple layout, clear headings, bold job titles, bulleted accomplishments | [Eye-tracking study by Ladders](https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-7-seconds/541582/): 7.4 seconds for a first look        | medium: small, by a job site         |
| Bullets open with an action verb, never "responsible for"                | [Harvard career services](https://careerservices.fas.harvard.edu/resources/create-a-strong-resume)                                                                          | medium: expert advice, widely shared |
| Nothing generic, repetitive or inflated                                  | [Resume Genius survey, 2026](https://resumegenius.com/blog/job-hunting/hiring-trends-report-2026): text that reads as generated is the second most cited red flag           | medium: a survey by a vendor         |
| No negative explanations                                                 | [Ladders](https://www.theladders.com/career-advice/10-things-to-never-include-in-your-resume), [Robert Half](https://www.roberthalf.com/nz/en/insights/landing-job/exclude) | medium: advice that agrees           |
| The summary is short and does not repeat what is below it                | [University of Arizona](https://career.arizona.edu/resources/writing-a-resume-summary-statement/); lengths from one to five sentences                                       | medium: advice, lengths differ       |
| Licences are easy to find in regulated work                              | [Rasmussen University](https://www.rasmussen.edu/degrees/nursing/blog/nursing-resume-advice/), quoting a recruiter                                                          | medium: advice that agrees           |
| The posting's words where they are true                                  | [Interviews with 25 recruiters](https://enhancv.com/blog/does-ats-reject-resumes/): systems rarely reject by content, people search and sort                                | weak: small, by a vendor             |

## Where sources disagree

- **The headline's title.** [SHRM](https://www.shrm.org/topics-tools/news/organizational-employee-development/resume-writing-essentials-introduce-powerful-headline)
  recommends the target title, because recruiters search by title.
  [Others](https://enhancv.com/blog/changing-job-title-on-resume) want any title rooted in what was
  really done. We put the candidate's own title first and, for a change of field, name the move after
  it. That is a choice for honesty, not a finding that it works better.
- **Length.** A [2018 study by ResumeGo](https://www.fastcompany.com/90271521/are-one-page-or-two-page-resumes-better)
  found recruiters 2.3 times as likely to choose two pages. Others prefer one page for short careers.
- **Bullets per job.** [Monster](https://www.monster.com/career-advice/resume/one-page-vs-two-page-resume)
  says three or four. We allow six for the latest role. No experiment was found for either number.
- **Dates.** "Jan 2021" and "01/2021" are both recommended, and above all one format throughout. No
  source found recommends the `YYYY-MM` our rule asks for. It is how we store a date; what a template
  shows is resumekit's decision and is worth a review there.
- **Spanish.** Guides open bullets with a first-person verb without the pronoun: "Gestioné", "Reduje"
  ([Novoresume](https://novoresume.com/es/recursos/curriculum-espana)). What we write already does.
