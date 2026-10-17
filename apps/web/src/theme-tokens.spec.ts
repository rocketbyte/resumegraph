import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

/**
 * A pale token has a dark answer.
 *
 * The bug this exists to stop, which shipped: the reskin built its cards out of
 * hand-picked light `oklch()` values written straight into component
 * stylesheets. Dark mode never saw them, so it painted the theme's LIGHT text
 * onto those LIGHT cards — the score panel, the improvements list and the
 * identity row all went unreadable at once, on a screen the candidate had
 * chosen to make dark.
 *
 * Nothing caught it. Types cannot see CSS, lint cannot see a missing override,
 * and no screenshot test runs here. The checkable invariant is this one: a
 * token whose light value is PALE — a surface, a tint, a hairline — is a token
 * that must say something different when the screen is dark. A dark-mode
 * override that was forgotten shows up here as a pale colour with no answer.
 *
 * It does NOT check contrast, and it does not check the component stylesheets.
 * A component that writes a literal instead of using a token is a different
 * failure and is not visible from here.
 */

const CANDIDATES = [
  resolve(process.cwd(), '../../libs/ui-tokens/src/tokens.css'),
  resolve(process.cwd(), 'libs/ui-tokens/src/tokens.css'),
];
const TOKENS = CANDIDATES.find(existsSync) as string;

/**
 * Pale enough that light text lands on it. Well above any surface a dark theme
 * would use and well below the palest thing a light theme has, so the threshold
 * itself never needs tuning.
 */
const PALE = 0.6;

/**
 * White in BOTH themes on purpose: these label a saturated fill — the accent
 * button, the destructive one — and that fill is the same colour whichever
 * theme is showing. Every other exemption should be argued for here, in
 * writing, rather than added silently.
 */
const THEME_INDEPENDENT = new Set(['--color-on-accent', '--color-on-danger']);

function blockOf(css: string, selector: string): string {
  const start = css.indexOf(selector);
  expect(start, `${selector} not found in tokens.css`).toBeGreaterThan(-1);
  const open = css.indexOf('{', start);
  return css.slice(open + 1, css.indexOf('\n}', open));
}

function declarationsOf(block: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const [, name, value] of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    out.set(name, value.trim());
  }
  return out;
}

/** sRGB relative luminance, per WCAG. */
function luminance([r, g, b]: [number, number, number]): number {
  const lin = (u: number) =>
    u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4;
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function oklchToRgb(L: number, C: number, H: number): [number, number, number] {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const gamma = (x: number) =>
    x <= 0.0031308 ? 12.92 * x : 1.055 * clamp(x) ** (1 / 2.4) - 0.055;
  return [
    clamp(gamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)),
    clamp(gamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)),
    clamp(gamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)),
  ];
}

function toRgb(color: string): [number, number, number] | null {
  if (color.startsWith('#')) {
    const h =
      color.length === 4
        ? [...color.slice(1)].map((c) => c + c).join('')
        : color.slice(1);
    if (h.length < 6) return null;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [
      number,
      number,
      number,
    ];
  }
  const nums = (color.match(/-?[\d.]+/g) ?? []).map(Number);
  if (color.startsWith('oklch') && nums.length >= 3) {
    return oklchToRgb(nums[0], nums[1], nums[2]);
  }
  if (color.startsWith('rgb') && nums.length >= 3) {
    return [nums[0] / 255, nums[1] / 255, nums[2] / 255];
  }
  return null;
}

/**
 * The palest colour a value resolves to, following one `var()` hop — a gradient
 * counts as its lightest stop, because that is the part text has to survive.
 */
function palest(value: string, root: Map<string, string>, depth = 0): number {
  const indirect = value.match(/var\(\s*(--[\w-]+)/);
  if (indirect && depth < 6) {
    const target = root.get(indirect[1]);
    return target ? palest(target, root, depth + 1) : -1;
  }
  const colors = value.match(
    /oklch\([^)]*\)|#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/g,
  );
  if (!colors) return -1;
  const lums: number[] = [];
  for (const color of colors) {
    const rgb = toRgb(color);
    if (rgb) lums.push(luminance(rgb));
  }
  return lums.length ? Math.max(...lums) : -1;
}

describe('theme tokens', () => {
  it('gives every pale token a dark-mode answer', () => {
    const css = readFileSync(TOKENS, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const light = declarationsOf(blockOf(css, ':root'));
    const dark = declarationsOf(blockOf(css, "[data-theme='dark']"));

    const unanswered: string[] = [];
    for (const [name, value] of light) {
      if (!/^--(color|gradient|panel|ring)-/.test(name)) continue;
      if (THEME_INDEPENDENT.has(name)) continue;
      if (dark.has(name)) continue;
      if (palest(value, light) > PALE) unanswered.push(`${name}: ${value}`);
    }

    expect(
      unanswered,
      'these tokens are pale in light mode and unanswered in dark, so dark mode ' +
        'will paint its light text onto a light surface:\n  ' +
        unanswered.join('\n  '),
    ).toEqual([]);
  });

  it('overrides nothing in dark that light does not define', () => {
    // A typo in the dark block is silent: the token simply never applies, and
    // the light value is what a dark screen keeps showing.
    const css = readFileSync(TOKENS, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const light = declarationsOf(blockOf(css, ':root'));
    const dark = declarationsOf(blockOf(css, "[data-theme='dark']"));

    const orphans = [...dark.keys()].filter((name) => !light.has(name));
    expect(
      orphans,
      `these dark-mode tokens have no light definition:\n  ${orphans.join('\n  ')}`,
    ).toEqual([]);
  });
});

/**
 * A component stylesheet does not get to decide a theme's colour.
 *
 * The leak this caught: `--color-bg: #f5f5f5` was added to the `:root` block in
 * `side-panel.css` to give the light app a softer ground. It worked — and it
 * also set the ground in DARK mode, because a plain `:root` in a component
 * sheet has the same specificity as `[data-theme='dark']` in the token library
 * and loads after it. The dark app grew a light grey frame around every card.
 *
 * A component `:root` is still the right home for layout customs a host screen
 * has to read — `--side-panel-w`, `--page`, `--measure`. It is never the right
 * home for a colour, because a colour is the one kind of value that has to
 * answer differently per theme, and this is the one place that cannot.
 */
describe('theme ownership', () => {
  it('lets no stylesheet outside the token library or the app theme set a colour token', () => {
    const roots = [
      resolve(process.cwd(), 'src'),
      resolve(process.cwd(), 'apps/web/src'),
    ].filter(existsSync);

    const sheets: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walk(path);
        else if (path.endsWith('.css')) sheets.push(path);
      }
    };
    roots.forEach(walk);
    expect(sheets.length).toBeGreaterThan(0);

    const offenders: string[] = [];
    for (const sheet of sheets) {
      /* The web app's theme, generated from its shadcn preset, owns the app's
         colours (`web-redesign`, #123) — including the bridge that maps the
         old token names onto it. Nothing else may. */
      if (sheet.endsWith(`src${'/'}theme.css`)) continue;
      const css = readFileSync(sheet, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      // Every `:root { … }` block in the file, however it is qualified.
      for (const [, body] of css.matchAll(/:root[^{]*\{([^}]*)\}/g)) {
        for (const [, name] of body.matchAll(/(--[\w-]+)\s*:/g)) {
          if (/^--(color|gradient|panel|ring|shadow)-/.test(name)) {
            offenders.push(`${relative(roots[0], sheet)} sets ${name}`);
          }
        }
      }
    }

    expect(
      offenders,
      'a colour set in a component :root applies to BOTH themes — it belongs in ' +
        'the token library:\n  ' +
        offenders.join('\n  '),
    ).toEqual([]);
  });
});
