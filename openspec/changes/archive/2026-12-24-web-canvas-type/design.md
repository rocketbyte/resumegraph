# web-canvas-type — Design

The values are the canvas's own ("Tailor Wizard Redesign"):

| token                  | before                   | after                    |
| ---------------------- | ------------------------ | ------------------------ |
| `--font-sans/display`  | Nunito                   | Figtree                  |
| `--color-text`         | `#18181b`                | `oklch(0.25 0.015 255)`  |
| `--color-text-muted`   | `#52525b`                | `oklch(0.5 0.015 255)`   |
| `--color-accent`       | `oklch(0.545 0.195 258)` | `oklch(0.48 0.13 256)`   |
| `--color-accent-hover` | `oklch(0.47 0.175 258)`  | `oklch(0.4 0.12 256)`    |
| `--color-accent-alt`   | `oklch(0.6 0.195 258)`   | `oklch(0.55 0.14 256)`   |
| `--color-accent-ink`   | `oklch(0.45 0.12 256)`   | `oklch(0.4 0.12 256)`    |
| `--color-focus-ring`   | `oklch(0.6 0.195 258)`   | `oklch(0.58 0.14 256)`   |
| `--color-border`       | `#ebebee`                | `oklch(0.92 0.005 255)`  |
| `--color-bg`           | `oklch(0.982 0.003 255)` | `oklch(0.975 0.004 255)` |

Contrast: the accent is darker than before, so white on it and it on white both rise (about 7:1).
Muted text at L 0.5 measures about 5.9:1 on white and 5.4:1 on `--color-surface-2`, above 4.5:1.

Figtree is loaded with Google Fonts at weights 400–800, as Nunito was.

## The product blue

The canvas's accent is the product's one blue: the `--blue-*` scale is rebuilt at hue 256 around it
(`--blue-500` is the accent, `--blue-600` its hover), and the accent gradient and the AI gradient
start from it. Dark mode's accent stays `--blue-400`, now the same hue. The logo keeps its colours:
it is the marketing site's canonical asset.

## Figtree, not Plus Jakarta Sans

Plus Jakarta Sans shipped first, from the canvas. On real screens the owner found it hard-edged and
asked for a softer face. Figtree keeps the canvas's clean, even rhythm with rounder, more open
letters, closer to the warmth #143 wanted from Nunito without Nunito's playfulness.
