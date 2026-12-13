# Chrome Web Store listing

Paste these into the Chrome Web Store Developer Dashboard. The extension's **name**, **summary**
and **icon** come from the package (`public/_locales`, `public/icons`) and need no entry.

## Store listing

**Name:** Resume Graph: AI Resume Tailoring & Job Tracker (ES: Resume Graph: currículum con IA y
seguimiento de ofertas), from `extName` in `_locales`.

**Category:** Productivity · **Language:** English (add Spanish under "Localized store listing")

### Description — English

Stop losing track of the jobs you apply to, and stop typing the same details into every
application.

Resume Graph saves the job posting you're looking at to your job application tracker in one
click. Open the extension on LinkedIn, Indeed, a company careers page or any other job site: the
role, company, location and the full job description are filled in for you. Check them, choose
whether you've applied yet, and save.

What you get
• One click from any job posting to your tracker, with the job description saved alongside it.
• Already saved it? The extension recognises the same posting and opens it instead.
• Fill applications from your Resume Graph profile. On an application form (Greenhouse, Lever,
Ashby and most careers pages), you see exactly which details will be used, then one click fills
in your name, email, phone, location, links and education, attaches the resume you tailored for
that job, and adds its cover letter. You check every answer and press Submit on the site
yourself. Then mark it as applied in one click.
• Tailor a resume to the job you're looking at, without copying the posting.
• The posted salary range and your own note are saved with the job.
• Select a job description on any page, right-click, and tailor your resume to it, or just save
the job. You answer a few questions about your real experience in Resume Graph.
• My resumes: every resume you've made, to download as a PDF or open in Resume Graph.
• Open it from the keyboard: Alt+Shift+R.
• Everything else in Resume Graph, free on every plan: a board and a list of every application,
an interview calendar with one-click join, follow-up reminders and insights on your search.
• When you're ready, tailor a resume to that exact job from the description you saved.

Private by design
• It reads a page only when you click the extension, and only that tab.
• Nothing is sent until you press Save, and nothing on a page changes until you press Fill.
• It never submits an application and never answers screening questions for you.
• No browsing history, no tracking, no ads. Your data is never sold.

Requires a free Resume Graph account: https://resumegraph.io

### Description — Spanish

Deja de perder la pista de las ofertas a las que postulas, y de escribir los mismos datos en cada
solicitud.

Resume Graph guarda la oferta que estás viendo en tu seguimiento de postulaciones con un clic.
Abre la extensión en LinkedIn, Indeed, la página de empleo de una empresa o cualquier otro portal:
el puesto, la empresa, la ubicación y la descripción completa se completan solos. Revísalos, indica
si ya postulaste y guarda.

Lo que obtienes
• Un clic desde cualquier oferta hasta tu seguimiento, con la descripción guardada.
• ¿Ya la guardaste? La extensión reconoce la misma oferta y la abre.
• Rellena solicitudes con tu perfil de Resume Graph. En un formulario de solicitud (Greenhouse,
Lever, Ashby y la mayoría de las páginas de empleo), ves exactamente qué datos se usarán y un clic
completa tu nombre, correo, teléfono, ubicación, enlaces y formación, adjunta el currículum que
adaptaste para esa oferta y añade su carta de presentación. Tú revisas cada respuesta y pulsas
Enviar en el sitio. Luego la marcas como postulada con un clic.
• Adapta un currículum a la oferta que estás viendo, sin copiar la descripción.
• El rango salarial publicado y tu nota se guardan con la oferta.
• Selecciona la descripción de una oferta en cualquier página, haz clic derecho y adapta tu
currículum a ella, o solo guarda la oferta. Respondes unas preguntas sobre tu experiencia real en
Resume Graph.
• Mis currículums: todos tus currículums, para descargarlos en PDF o abrirlos en Resume Graph.
• Ábrela con el teclado: Alt+Shift+R.
• Todo lo demás de Resume Graph, gratis en todos los planes: tablero y lista de cada postulación,
calendario de entrevistas con acceso en un clic, recordatorios y estadísticas de tu búsqueda.
• Cuando quieras, adapta un currículum a esa oferta a partir de la descripción guardada.

Privada por diseño
• Solo lee una página cuando haces clic en la extensión, y solo esa pestaña.
• No envía nada hasta que pulsas Guardar, y no cambia nada en una página hasta que pulsas Rellenar.
• Nunca envía una solicitud por ti ni responde preguntas de selección.
• Sin historial de navegación, sin rastreo, sin anuncios. Tus datos nunca se venden.

Requiere una cuenta gratuita de Resume Graph: https://resumegraph.io/es

### Graphics (in this folder)

| Asset            | File                                                          |
| ---------------- | ------------------------------------------------------------- |
| Screenshots      | `screenshot-1-save.png` … `screenshot-4-board.png` (1280×800) |
| Small promo tile | `promo-tile-440x280.png`                                      |
| Store icon       | packaged (`icons/128.png`)                                    |

## Privacy practices

**Single purpose:** Help the user apply to jobs with Resume Graph: save the job posting on the
current tab to their job application tracker, and fill that tab's application form with their own
contact details and resume, for them to review and submit.

**Permission justifications**

| Permission      | Justification                                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `activeTab`     | Read the job posting on the tab where the user clicks the extension, only at that moment.                                                              |
| `contextMenus`  | Add a "Resume Graph" entry, with "Tailor my resume to this job" and "Save this job to my tracker", to the right-click menu when the user selects text. |
| `scripting`     | In that tab, on the user's click: read the posting, and fill the application form with the user's contact details and resume when they press Fill.     |
| `storage`       | Keep the one-time sign-in token handed over by resumegraph.io until the popup signs in with it.                                                        |
| Host permission | Call the Resume Graph API to save the application, check whether it is already tracked, read the chosen resume and record the submission.              |
| Remote code     | **No**, the extension uses no remote code. Everything it runs is in the package.                                                                       |

**Data usage:** tick **Personally identifiable information** (the user's name, email, phone and
location, read from their own resume to fill a form they chose), **Authentication information**
(the Resume Graph sign-in session) and **Website content** (the job posting the user chooses to
save). Leave everything else unticked.
Certify all three statements: not sold to third parties, not used for unrelated purposes, not used
for creditworthiness or lending.

**Privacy policy URL:** https://resumegraph.io/privacy

## Distribution

Public, all regions. (Use **Unlisted** for a first round with a few testers.)
