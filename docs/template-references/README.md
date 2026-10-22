# Template references

One image per catalog template, as the design was given. They are what each
template was built from and what a change to one is checked against — see
resumekit's `docs/template-contract.md` and its `template-author` agent, which both say to
work from the reference rather than from a stylesheet.

Kept here rather than in `apps/web/src`, where they arrived: they are not
application source, and nothing imports them.

## Origins and licences

Ten templates (`ten-new-templates`) reproduce published LaTeX designs. Each
reference image here is a rendering of that design's own sample, kept to check
the template against. The templates are fresh HTML and CSS written from these
images: no LaTeX source, font or artwork is copied, and every candidate in the
samples is the original author's placeholder, never a customer. The product
names each template by its own name and never by the design it follows.

| Template | Follows                         | Author                    | Licence    | Source                                                                        |
| -------- | ------------------------------- | ------------------------- | ---------- | ----------------------------------------------------------------------------- |
| Crimson  | Awesome CV                      | Byungjin Park (posquit0)  | LPPL       | https://github.com/posquit0/Awesome-CV                                        |
| Engineer | Jake's Resume                   | Jake Gutierrez            | MIT        | https://github.com/jakegut/resume                                             |
| Split    | Deedy Resume                    | Debarghya Das             | Apache-2.0 | https://github.com/deedy/Deedy-Resume                                         |
| Academic | moderncv, classic style         | Xavier Danaux             | LPPL       | https://github.com/xdanaux/moderncv                                           |
| Alta     | AltaCV                          | LianTze Lim               | LPPL       | https://github.com/liantze/AltaCV                                             |
| Prism    | Friggeri CV                     | Adrien Friggeri           | MIT        | https://github.com/afriggeri/cv                                               |
| Hipster  | Simple Hipster CV               | Overleaf gallery template | See source | https://www.overleaf.com/latex/templates/simple-hipster-cv/cnpkkjdkyhhw       |
| Scholar  | Elegant Resume Template         | Overleaf gallery template | See source | https://www.overleaf.com/latex/templates/elegant-resume-template/gcnbfnxkcwby |
| Portrait | Twenty Seconds Curriculum Vitae | Carmine Spagnuolo         | MIT        | https://github.com/spagnuolocarmine/TwentySecondsCurriculumVitae-LaTex        |
| Curve    | A customised Curve CV           | LianTze Lim               | LPPL       | https://www.overleaf.com/latex/templates/a-customised-curve-cv/mvmbhkwsnmwv   |

The two Overleaf gallery entries state their licence on the template's page;
check it there before redistributing the reference image itself.

The A4 references (Crimson, Academic, Alta, Hipster, Curve) are reproduced on US
Letter: the paginator and the export are Letter only. Measure them as
proportions of the page width, not in absolute points.
