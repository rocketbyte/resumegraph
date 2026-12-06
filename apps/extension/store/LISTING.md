# Chrome Web Store listing

Paste these into the Chrome Web Store Developer Dashboard. The extension's **name**, **summary**
and **icon** come from the package (`public/_locales`, `public/icons`) and need no entry.

## Store listing

**Category:** Productivity · **Language:** English (add Spanish under "Localized store listing")

### Description — English

Stop losing track of the jobs you apply to.

Resume Graph saves the job posting you're looking at to your job application tracker in one
click. Open the extension on LinkedIn, Indeed, a company careers page or any other job site: the
role, company, location and the full job description are filled in for you. Check them, choose
whether you've applied yet, and save.

What you get
• One click from any job posting to your tracker, with the job description saved alongside it.
• Already saved it? The extension recognises the same posting and opens it instead.
• Everything else in Resume Graph, free on every plan: a board and a list of every application,
an interview calendar with one-click join, follow-up reminders and insights on your search.
• When you're ready, tailor a resume to that exact job from the description you saved.

Private by design
• It reads a page only when you click the extension, and only that tab.
• Nothing is sent until you press Save.
• No browsing history, no tracking, no ads. Your data is never sold.

Requires a free Resume Graph account: https://resumegraph.io

### Description — Spanish

Deja de perder la pista de las ofertas a las que postulas.

Resume Graph guarda la oferta que estás viendo en tu seguimiento de postulaciones con un clic.
Abre la extensión en LinkedIn, Indeed, la página de empleo de una empresa o cualquier otro portal:
el puesto, la empresa, la ubicación y la descripción completa se completan solos. Revísalos, indica
si ya postulaste y guarda.

Lo que obtienes
• Un clic desde cualquier oferta hasta tu seguimiento, con la descripción guardada.
• ¿Ya la guardaste? La extensión reconoce la misma oferta y la abre.
• Todo lo demás de Resume Graph, gratis en todos los planes: tablero y lista de cada postulación,
calendario de entrevistas con acceso en un clic, recordatorios y estadísticas de tu búsqueda.
• Cuando quieras, adapta un currículum a esa oferta a partir de la descripción guardada.

Privada por diseño
• Solo lee una página cuando haces clic en la extensión, y solo esa pestaña.
• No envía nada hasta que pulsas Guardar.
• Sin historial de navegación, sin rastreo, sin anuncios. Tus datos nunca se venden.

Requiere una cuenta gratuita de Resume Graph: https://resumegraph.io/es

### Graphics (in this folder)

| Asset            | File                                                          |
| ---------------- | ------------------------------------------------------------- |
| Screenshots      | `screenshot-1-save.png` … `screenshot-4-board.png` (1280×800) |
| Small promo tile | `promo-tile-440x280.png`                                      |
| Store icon       | packaged (`icons/128.png`)                                    |

## Privacy practices

**Single purpose:** Save job postings from the current tab to the user's Resume Graph job
application tracker.

**Permission justifications**

| Permission      | Justification                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------- |
| `activeTab`     | Read the job posting on the tab where the user clicks the extension, only at that moment.       |
| `scripting`     | Run the posting reader in that tab to extract the role, company, location and description.      |
| `storage`       | Keep the one-time sign-in token handed over by resumegraph.io until the popup signs in with it. |
| Host permission | Call the Resume Graph API to save the application and check whether it is already tracked.      |
| Remote code     | **No**, the extension uses no remote code. Everything it runs is in the package.                |

**Data usage:** tick **Authentication information** (the Resume Graph sign-in session) and
**Website content** (the job posting the user chooses to save). Leave everything else unticked.
Certify all three statements: not sold to third parties, not used for unrelated purposes, not used
for creditworthiness or lending.

**Privacy policy URL:** https://resumegraph.io/privacy

## Distribution

Public, all regions. (Use **Unlisted** for a first round with a few testers.)
