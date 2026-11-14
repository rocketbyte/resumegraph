# web-professional-tone — Design

## Why remove rather than replace

A character, even a person (Ari was drawn for this), still makes the app a mascot product. The
candidate trusts a tool that shows them the work and their data plainly. So every place the buddy
held gets the thing that carries meaning there (a phase list, a score, a question) and, where a
screen needs a visual anchor, a Tabler icon in the same style as the sidebar and the empty states.

## Each screen

| Where                        | Before                   | After                                                    |
| ---------------------------- | ------------------------ | -------------------------------------------------------- |
| Wizard, analysis             | thinking avocado in halo | `IconFileSearch` on a surface disc in the same halo      |
| Wizard, building             | hustle → celebrate       | nothing: the phase list beside the page already shows it |
| Wizard / coach, question     | avatar + speech bubble   | the question card alone, a regular rounded card          |
| Coach, welcome               | greeting avocado         | nothing: the heading leads                               |
| Coach, writing               | hustle avocado           | `Spinner` (size 8) above the caption                     |
| Assessments, next up         | wave / greeting / jump   | icon tile: `IconChecklist`, `IconCircleCheck` when done  |
| Assessment result, excellent | celebrating avocado      | nothing: the score ring and the verdict                  |

Live regions and captions are unchanged; the buddy was decorative (`aria-hidden`), so what a
screen reader announces does not change.

## Voice

- State facts and the next step; don't cheer. "3 tests done" rather than "You're on a roll: 3 done!".
- No exclamation marks, slang ("Legendary", "Nice"), or a first-person coach ("I'll add…"); the
  product speaks as itself ("Your answers are added to your resume").
- Congratulating a real outcome stays when it is earned and plain ("Congratulations on the new
  role"), as does "Welcome to {plan}" after a purchase. Both lose nothing by staying.
- Spanish follows the same rules (no "¡…!" cheering, "tú" kept as elsewhere).

## Out of scope

The palette and the liquid halo (`web-warm-look`, `tailor-wizard-polish`) stay. If the app still
reads as too soft once the character is gone, that is a separate change to the tokens.
