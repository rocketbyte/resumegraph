# Design: marketing-site-refresh

## Page order

| #   | Band                                 | Job                                         | CTA                  |
| --- | ------------------------------------ | ------------------------------------------- | -------------------- |
| 1   | Hero, screenshot                     | Say what it is and start without an account | `/try/tailor`        |
| 2   | Pain                                 | One line of recognition                     | none                 |
| 3   | Scroll story, six chapters           | Show the whole product                      | one, after chapter 6 |
| 4   | Templates gallery                    | Kept                                        | none                 |
| 5   | Proof: the rulebook, never inventing | Trust                                       | none                 |
| 6   | Pricing                              | From the catalog                            | per plan             |
| 7   | FAQ                                  | Objections                                  | none                 |
| 8   | Closing                              | One action                                  | `/try/tailor`        |

Removed as separate bands, because the story now carries them: the three-step process, career
changers, career profile, the comparison and the tracker band. The comparison moves to
`/job-tracker`, and career changers becomes an FAQ entry.

## Copy for approval

**Hero**

- EN: "Tailor your resume to any job. Track your whole search for free."
- ES: "Adapta tu currículum a cada oferta. Organiza toda tu búsqueda gratis."
- Lede EN: "Paste a job post and get a resume made for it, written only from your real experience.
  Then keep every application, interview and reminder in one place."
- Lede ES: "Pega una oferta y recibe un currículum hecho para ella, escrito solo con tu experiencia
  real. Después, ten cada postulación, entrevista y recordatorio en un solo lugar."
- CTA: "Tailor my resume free" / "Adaptar mi currículum gratis"
- Link: "or start from a blank page" / "o empieza desde cero"
- Under it: "No account. No card." / "Sin cuenta. Sin tarjeta."

**Chapters**

| Screen       | EN heading                         | EN line                                                                                                                       | ES heading                           | ES line                                                                                                                     |
| ------------ | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Board        | Every application, at a glance     | Drag a card from Applied to Accepted and always know where you stand. Free, with no limit.                                    | Cada postulación, de un vistazo      | Mueve cada tarjeta de Postulada a Aceptada y sabe siempre dónde estás. Gratis y sin límite.                                 |
| Reminders    | Never miss a follow-up             | Set a reminder on any application and see what's due today.                                                                   | Nunca olvides un seguimiento         | Pon un recordatorio en cualquier postulación y ve qué toca hoy.                                                             |
| Calendar     | See what's coming                  | Every interview round and deadline in one calendar, with its time zone and meeting link.                                      | Mira lo que viene                    | Cada entrevista y fecha límite en un calendario, con su zona horaria y enlace.                                              |
| Tailoring    | A resume made for this job         | See what the job asks for and what your resume already shows. Answer a few questions, and it's written only from what's true. | Un currículum hecho para esta oferta | Ve lo que pide la oferta y lo que tu currículum ya muestra. Responde unas preguntas y se escribe solo con lo que es cierto. |
| Cover letter | The letter, without the blank page | Written from the same resume and answers, so the two always agree.                                                            | La carta, sin la página en blanco    | Escrita con el mismo currículum y tus respuestas, para que siempre coincidan.                                               |
| Assessments  | Prove what you know                | Take a skills test, see your score, and show it on your public resume if you want to.                                         | Demuestra lo que sabes               | Haz una prueba de habilidades, mira tu resultado y muéstralo en tu currículum público si quieres.                           |

**Closing**

- EN: "Your next application starts here." ES: "Tu próxima postulación empieza aquí."

## Sample candidate

Daniela Reyes, Senior Accountant. Companies are invented and each is checked against a search
before capture: Harbor & Pine CPAs, Oakline Advisors, Caldera Health, Brightwater Foods, Lumen
Freight, Northgate Logistics. The board holds cards in Saved, Applied, Screening, Interviewing and
Offer, and one in Accepted: Senior Accountant at Harbor & Pine CPAs. Each story image carries a
"Sample data" label. Spanish pages use Spanish screenshots.

## Decisions

### 1. Real screenshots, captured by a script

A hand-drawn mock drifts from the product. A script seeds the local stack, captures at 2x in both
languages and writes WebP, so re-shooting after a redesign is one command.

### 2. CSS scroll-driven animation, behind `@supports`

Each chapter is a `position: sticky` card the next one covers, and a chapter's screen rises in with `animation-timeline: view()` where supported. This needs no script, so the one-script rule and the
CSP hold, and scrolling stays native. Without support, or under reduced motion, the chapters are an
ordinary stacked page with every word and image visible. No scroll hijacking. Browser coverage is
checked by looking in Chrome, Safari and Firefox before release.

### 3. Image budget

Hero under 120 KB, each chapter under 90 KB, 1 MB for the home page. A spec test fails the build
past it.

### 4. Search

Each intent gets one page. The priorities below are judgement: no keyword volume data was available.

| Intent                                       | Page                       |
| -------------------------------------------- | -------------------------- |
| tailor resume to job description, ATS resume | home                       |
| free job application tracker                 | `/job-tracker`             |
| job search calendar, interview tracker       | new `/job-search-calendar` |
| free skills assessment                       | new `/skills-assessments`  |
| cover letter                                 | `/cover-letter-guide`      |
| resume examples, accountant resume           | `/resume-examples`         |

`FAQPage` stays because it mirrors visible copy and costs nothing, but no rich result is assumed.
Reports that Google narrowed it could not be confirmed from a primary source. `SoftwareApplication`
carries offers and no `aggregateRating`, because there are no real ratings.

## What competitors do

Reviews describe Teal and Huntr as builder plus tracker with a free tier, Rezi as ATS scoring, and
Jobscan as a scanner. These are third-party sources and approximate. The gap to sell is the whole
search in one place, started without an account, with nothing invented. Prices are not compared on
the page.

## Decisions made while building

- The comparison stays in the proof band, and the hero has a tab card that switches the product screen on a strong panel, as CSS radios with no script. It replaces the row of links and the full-window growth of the hero screen.
- The recorded walkthrough is hidden, at the owner's request. `SHOW_WALKTHROUGH` in `render.ts` brings back click-to-play under the story and its `VideoObject` together.
- Reference: tealhq.com. Its page would not load for review, so the layout here is not derived from it; the pairing of a wide headline with one product screen comes from its search results and pages. Its "6x" claim is not used.
- The site moves from soft tints to strong colour bands, at the owner's request, following the example Teal screenshot the owner shared.
- The masthead holds Product and Resources menus, plus Pricing. They are native popovers: full-width sheets over a dimmed page, with no script. One `renderNav` serves every page, and below 62rem one button opens everything. Browsers without popover keep Pricing and the footer's links.
