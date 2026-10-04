# Design — template-skill-tags

## What the references draw

Measured on the 1653×2339 originals (A4 at 200 dpi, 1 px = 0.36pt):

| Reference     | Tag ink    | Weight  | Rule              | Pad (each side) | Gap   | Row pitch |
| ------------- | ---------- | ------- | ----------------- | --------------- | ----- | --------- |
| Timeline      | body slate | bold    | 2 px of `#a9a9a9` | 16–17 px        | 19 px | 74 px     |
| Stylish       | black      | regular | 2 px of `#a9a9a9` | 16–17 px        | 20 px | 65 px     |
| Creative      | body slate | bold    | 2 px of `#a9a9a9` | 17 px           | 18 px | 67 px     |
| Double Column | body slate | bold    | 2 px of `#a9a9a9` | 17 px           | 18 px | 68 px     |

The rule is a 0.75pt line of `#a9a9a9`, the width of its tag. Stylish's category is the accent
blue, regular, about 1.12× the tags, with about 2.2em between one group's last rule and the next
category. Timeline's and Double Column's tags are about 1.12× their body text; Stylish's and
Creative's match it. These are tuned as proportions of each template's own type rather than copied
in points, because each template keeps its own typeface and sizes.

## The run: `tpl-keywords--tags`

```html
<div class="tpl-keywords tpl-keywords--tags" data-block data-split>
  <ul class="tpl-bullets">
    <li class="tpl-bullet">Python</li>
    …
  </ul>
  <!-- group 1 -->
  <ul class="tpl-bullets">
    <li class="tpl-bullet">Hive</li>
    …
  </ul>
  <!-- group 2 -->
</div>
```

The wrapper is the flex container and each group's `ul` is `display: contents`, so every skill of
every group is one run, as the references show. It is the markup `groups: bullets` already emits;
only a kit class is added, so editing is unchanged: each skill is edited, added, moved and removed
on its own, and the chrome is absolutely positioned and takes no space in the run.

## Labelled groups: `groups: tags`

```html
<div class="tpl-skill-tags">
  <div class="tpl-skill-tags__group" data-block>
    <!-- entry: rail, space -->
    <span class="tpl-skill-tags__label">Client-Side</span>
    <!-- editable category -->
    <div class="tpl-keywords tpl-keywords--tags">
      <ul class="tpl-bullets">
        …
      </ul>
    </div>
  </div>
</div>
```

Each group is a collection entry like the grid's: a rail, recorded space, move, remove, an
editable category. A group with no category prints no label while read and offers its placeholder
while authoring — the rule every other field follows. The tags inside are the same variant, so
the look of a tag has one definition.

## What a parser reads

Phase 1 of `template-fidelity-pass` found that a wrapping row of skills extracts as "Python SQL
Tableau" when the gap between them is a word space. Here the gap between two skills' glyphs is the
padding of both plus the gap — about 2em — and `pdftotext` treats it as a column boundary: printed
from Chromium, each skill is its own block, and `pdftotext -layout` separates them with runs of
spaces. Measured on the printed templates, not assumed.

## Pagination

The run is `data-split`, so the paginator moves skills one at a time, as it did for the boxed and
inline variants. A labelled group is a block, as a grid group is.
