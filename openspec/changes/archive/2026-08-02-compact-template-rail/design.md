# Design — compact-template-rail

## 1. The miniature belongs to the template, not to the rail

The defect this change exists to fix is a single generic drawing reused for every
template. Any fix that keeps the drawing in the rail reproduces it: the rail
would branch on `template.id`, and the day a third template is added the rail is
the file that has to know about it — while the person adding the template is
editing a folder two directories away and has no reason to look.

So the miniature is **owned by the template**, in the template's own folder,
beside the stylesheet whose look it depicts. Adding a template stays what it has
been since #29: one catalog entry, one document, one registry line — plus, now,
one thumbnail, all within the template's own scope.

`Record<TemplateId, ComponentType>` makes the obligation total. A catalog entry
with no miniature is a type error, not a blank card discovered in review.

**Why a separate module from `registry.ts`.** The registry imports both Craft.js
documents. The chooser draws a static 5rem picture and has no use for the editing
machinery, and making the rail import it would also mean no test of the chooser
can run without standing up an `<Editor>`. That coupling is exactly why the
identical-miniature bug survived: the rail had no test of its own. A separate
`thumbnails.ts` keeps the chooser independent of the editor, and the parity
assertion lives in the rail's suite — with the consumer that breaks when it is
violated, rather than with the lock tests it has nothing to do with.

**Why not derive the miniature from the real document.** Rendering the actual
template at thumbnail scale would guarantee it never drifts, and it is the wrong
trade. It means two more full document renders on every keystroke — inside the
editor's tightest budget, where pagination already measures the whole flow — to
draw something 5rem tall. It also renders the _candidate's_ resume into a picker,
which is a picture of their content where a picture of the template's shape is
what the question needs. The miniatures are static, and the risk of drift is
bounded by their being an abstraction: they depict a header band and a column
count, not a font stack.

## 2. Two-up, and the sizes that follow

The rail is a picker in a sidebar, next to the document it changes. Its job is
answered by shape and name, not by legibility of the miniature's contents — you
cannot read a resume at 5rem and nobody tries.

|                             | before | after   |
| --------------------------- | ------ | ------- |
| rail width                  | 15rem  | 13rem   |
| cards per row               | 1      | 2       |
| card width                  | ~15rem | ~5.9rem |
| miniature height            | ~19rem | ~6.6rem |
| chooser height, 2 templates | ~40rem | ~9rem   |

The grid is `repeat(auto-fill, minmax(4.75rem, 1fr))` rather than a fixed two
columns: at the rail's width it settles at two, and a wider rail or a
narrow-screen reflow gets more without a media query per breakpoint.

The miniature keeps the `8.5 / 11` aspect ratio. It is a picture of a page, and a
page that is not page-shaped is the one detail at this size that reads as wrong.

## 3. The page size moves to the description

The card previously carried the template's name and its page size. Both catalog
templates are US Letter, so the second line was identical on every card — a line
of text per card that distinguishes nothing, on the control whose entire job is
distinguishing. It moves to the description block, where the _selected_
template's facts are already stated.

This is a change to a requirement's letter, not its intent: the rail still tells
a candidate the page size before they commit, and now tells them once instead of
once per card.

## 4. The guarantees are a disclosure

The rail's own reasoning, written when the ordering was decided in #31: the ATS
guarantees "are read once and then never again, while the chooser is the reason
the rail exists". That argument put them last. It also argues for their being
**closed** last — five lines of small print, permanently occupying the rail, to
answer a question asked once per account.

A native `<details>`/`<summary>`, not a custom widget: it is keyboard operable,
announced as a disclosure, and works with find-in-page opening it, none of which
a `useState` and a `div` get without work. Its label states what it contains, so
closing it hides nothing a candidate cannot see they are missing.

The reassurance is still last in reading order, so #31's requirement holds
unchanged in that respect.

## 5. What the miniatures actually draw

Both are CSS boxes, not images or SVG: they inherit the sheet frame, they scale
with the card, and they carry no asset to load. Neither takes a design-system
token for its paper or its ink — a miniature of a document is showing paper, and
a dark thumbnail in dark mode would be showing something else, which is the same
rule the sheet in the editor follows.

- **Harvard** — a centred name bar, a full-width rule, then alternating heading
  rules and body lines. Its single column is the whole point of the drawing.
- **Executive** — a navy band across the top with a white monogram square, then
  a heading and a **two-column** block of short lines. The band and the columns
  are precisely the two things that make it not Harvard.

Both are `aria-hidden`; the card's accessible name is the template's name. A
screen reader gets the name and the selected state, and loses nothing, because
the picture is a redundant encoding of the word beside it.
