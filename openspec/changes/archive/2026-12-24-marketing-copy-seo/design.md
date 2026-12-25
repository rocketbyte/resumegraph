# Design — marketing-copy-seo

## Copy

Each heading names the reader's situation or outcome; each body keeps the claim the product
supports. Spanish is written for its reader, not translated line by line.

| Where        | English                                                       | Spanish                                                                   |
| ------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Hero eyebrow | For every job you apply to                                    | Para cada oferta a la que te postulas                                     |
| Hero sub     | Paste the job post. Answer a few quick questions … own words. | Pega la oferta. Responde unas preguntas rápidas … tus propias palabras.   |
| Problem H2   | You’re qualified. Your resume just doesn’t say it their way.  | Tienes la experiencia. Tu currículum no la cuenta como la oferta la pide. |
| How H2       | From job post to tailored resume in about ten minutes.        | De la oferta a un currículum adaptado en unos diez minutos.               |
| Fit H2       | Changing roles or industries? That’s where it helps most.     | ¿Cambias de puesto o de sector? Ahí es donde más te ayuda.                |
| Proof H2     | Your experience, finally told the way it deserves.            | Tu experiencia, contada como se merece.                                   |
| Included H2  | Cover letter, translation and PDF — a click from your resume. | Carta, traducción y PDF, a un clic de tu currículum.                      |
| Pricing H2   | Start free. Upgrade when your search picks up.                | Empieza gratis. Mejora tu plan cuando tu búsqueda se acelere.             |
| Closing lede | Your next application deserves a resume written for it.       | Tu próxima postulación merece un currículum escrito para ella.            |

## VideoObject

Added to the home page's existing `@graph` only when `SiteCopy.heroVideo` is set, so Spanish
carries none. `HERO_VIDEO` gains `name`, `description`, `uploadDate` and `duration` (ISO 8601);
`thumbnailUrl` and `contentUrl` are the poster and the 1080p source, made absolute with
`SITE_URL`.

## Playback after load

The page script calls `play()` on the window's `load` event (immediately if it has already
fired). With `preload="none"`, nothing is fetched before then; the poster shows until it plays.

## Template card heading

`<div class="tpl__label"><h3 class="tpl__title"><a class="tpl__name">Name</a></h3><a
class="tpl__badge">ATS-safe</a></div>` — the flex row is unchanged; the heading resets its
margin and inherits the label's type.
