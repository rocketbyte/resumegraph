# Design — template-fidelity-pass

## Skills as an invisible table

```yaml
- { section: skills, groups: grid }
```

```html
<div class="tpl-skill-grid">
  <!-- the section's list -->
  <div class="tpl-skill-grid__group" data-entry data-block>
    <!-- one group, addressable -->
    <span class="tpl-skill-grid__label">Marketing</span>
    <!-- editable category -->
    <ul class="tpl-bullets">
      <li class="tpl-bullet">SEO</li>
      …
    </ul>
    <!-- one skill per cell -->
  </div>
</div>
```

- **One row per group, two cells.** The label column has a fixed width
  (`--tpl-skill-grid-label`), so every group's skills start at the same left edge. A group with no
  category lets its skills take the whole row while the document is read; while authoring the
  empty category is offered with its placeholder.
- **Skills in auto-fitting columns**: `repeat(auto-fill, minmax(--tpl-skill-grid-column, 1fr))`.
  A grid, not CSS `columns`, because each skill is an editable row with its own controls, and a
  box broken across columns cannot carry them.
- **Narrow columns** are detected by a container query on the list
  (`container: tpl-skill-grid / inline-size`, stacked below 240pt): the label becomes a subheading
  and the skills one per line. No template has to say which of its columns is narrow.
- **Each group is a block.** The list is not `data-split`: the paginator would push single cells
  of a grid row apart. A group is a few lines, so it moves whole.
- **Editing** reuses what exists: the group is a `Collection` entry (rail, space, move, remove);
  the category is an `EditableText`; the skills are an `EditableBulletList` with the keyword
  placeholder, so each skill is added, removed and edited on its own.

### What a parser reads

Measured, not assumed: Chromium printed a list with five ways of hiding a ", " between items, and
`pdftotext` read the result. A separator that is clipped, transparent or zero-sized is dropped
from the PDF entirely; only a visible glyph survives. What does survive is the cell boundary: with
one skill per grid cell, both `pdftotext` and `pdftotext -layout` read one skill per line or per
column. A wrapping flex row, by contrast, extracted "Python SQL Tableau" with single spaces — three
skills that read as one. So the separator is the structure: every skill is its own `li` in its own
cell, never two skills in one line box. The one way to lose it is a skill longer than its column,
which wraps inside the cell; `--tpl-skill-grid-column` is sized so that is rare.

## Certifications

`as: bullets` already exists and three templates use it. A certification is a name of several
words, usually longer than a skill, so a single column is the right shape and a grid would wrap
most of them. Reused rather than duplicated.

## Languages

`kit/language.css` lays the row out as a grid of three columns placed explicitly: the name in a
fixed column (`--tpl-language-name`), the level word, and the meter at the far edge. The chrome is
absolutely positioned and takes no cell.
