import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  DENSITIES,
  DOCUMENT_FONTS,
  INK_COLORS,
  SCALE_MAX,
  SCALE_MIN,
  THEMES,
  resolveTemplates,
  type DocumentStyle,
  type FieldFormat,
} from '@cvgs/core';
import { ControlRail } from './ControlRail.js';

const RAIL_DIR = dirname(fileURLToPath(import.meta.url));

/**
 * The rail: every control that governs how the document looks, in one column.
 *
 * Three properties are worth defending, and only the first two were true of the
 * toolbar this replaced:
 *
 *   - it cannot express anything outside the catalog;
 *   - it never acts on an invisible target;
 *   - **a document control and a line control are never in the same group** —
 *     which is the confusion #47 exists to end, and the only one of the three
 *     that is about arrangement rather than behaviour.
 */

const STYLE: DocumentStyle = { font: 'helvetica', ink: 'ink', scale: 1 };

/** The rail fetches its template list; answer from the catalog, synchronously. */
const client = { listTemplates: async () => resolveTemplates() };

/**
 * A harness rather than a bare render, because the auto-switch is about a
 * CHANGE of selection: the tests have to re-render the same rail with a
 * different `selectedFormat`, which is exactly what the editor does.
 */
const styles: DocumentStyle[] = [];
const patches: Partial<Omit<FieldFormat, 'path'>>[] = [];
const chosen: string[] = [];

function Harness({
  selected = null,
  style,
  note,
}: {
  selected?: FieldFormat | null;
  style?: Partial<DocumentStyle>;
  note?: string;
}) {
  return (
    <ControlRail
      templateId="harvard"
      onChooseTemplate={(id) => chosen.push(id)}
      templateClient={client}
      style={{ ...STYLE, ...style }}
      onStyleChange={(s) => styles.push(s)}
      selectedFormat={selected}
      onFieldChange={(p) => patches.push(p)}
      note={note}
    />
  );
}

function rail(
  overrides: {
    style?: Partial<DocumentStyle>;
    selected?: FieldFormat | null;
    note?: string;
  } = {},
) {
  styles.length = 0;
  patches.length = 0;
  chosen.length = 0;
  const view = render(
    <Harness
      selected={overrides.selected ?? null}
      style={overrides.style}
      note={overrides.note}
    />,
  );
  return { styles, patches, chosen, view };
}

/** A section by its accessible name — the heading a reader navigates by. */
function section(name: string): HTMLElement {
  return screen
    .getByRole('region', { name: 'Document controls' })
    .querySelector(`section[aria-label="${name}"]`) as HTMLElement;
}

const tab = (name: string) => screen.getByRole('tab', { name });
const openTab = (name: string) => fireEvent.click(tab(name));
const activeTab = () =>
  screen
    .getAllByRole('tab')
    .find((t) => t.getAttribute('aria-selected') === 'true')?.textContent;

describe('the rail’s shape', () => {
  it('is one column of two tabs, templates first', () => {
    rail();
    expect(screen.getByRole('tablist', { name: 'Control panels' }));
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Templates',
      'Style',
    ]);
    expect(activeTab()).toBe('Templates');
  });

  it('labels each panel by the tab that opens it', () => {
    rail();
    const panels = document.querySelectorAll('[role="tabpanel"]');
    expect(panels).toHaveLength(2);
    for (const [i, name] of ['Templates', 'Style'].entries()) {
      expect(panels[i].getAttribute('aria-labelledby')).toBe(tab(name).id);
      expect(
        document.getElementById(tab(name).getAttribute('aria-controls')!),
      ).toBe(panels[i]);
    }
  });

  it('lets either tab be reached whatever the selection is', () => {
    rail({ selected: { path: 'summary' } });
    openTab('Templates');
    expect(activeTab()).toBe('Templates');
    openTab('Style');
    expect(activeTab()).toBe('Style');
  });

  it('moves between tabs with the arrow keys', () => {
    rail();
    fireEvent.keyDown(tab('Templates'), { key: 'ArrowRight' });
    expect(activeTab()).toBe('Style');
    fireEvent.keyDown(tab('Style'), { key: 'ArrowLeft' });
    expect(activeTab()).toBe('Templates');
  });

  it('shows the document’s settings without operating a control, within its tab', () => {
    rail({ style: { scale: 1.15, font: 'georgia' } });
    openTab('Style');
    const type = section('Type');
    expect(within(type).getByRole('combobox')).toHaveProperty(
      'value',
      'georgia',
    );
    expect(within(type).getByText('115%')).toBeTruthy();
    expect(within(type).getByRole('group', { name: 'Document colour' }));
  });

  it('carries the screen’s framing of its own document', () => {
    rail({ note: 'This is your record, not a document to send.' });
    openTab('Style');
    expect(
      screen.getByText('This is your record, not a document to send.'),
    ).toBeTruthy();
  });
});

describe('the tab follows the selection', () => {
  it('opens Style when a line is selected', () => {
    const { view } = rail();
    expect(activeTab()).toBe('Templates');

    view.rerender(<Harness selected={{ path: 'summary' }} />);
    expect(activeTab()).toBe('Style');
  });

  it('leaves the rail alone when the selection is cleared', () => {
    // Clicking the page background is not a request for anything.
    const { view } = rail({ selected: { path: 'summary' } });
    expect(activeTab()).toBe('Style');

    view.rerender(<Harness selected={null} />);
    expect(activeTab()).toBe('Style');
  });

  it('respects a tab the candidate opened, until the selection changes', () => {
    /*
     * The rule the naive effect gets wrong. An effect keyed on "is something
     * selected" re-asserts Design on every render, so opening Templates by hand
     * throws the candidate straight back out and the tab bar looks broken.
     */
    const { view } = rail({ selected: { path: 'summary' } });
    expect(activeTab()).toBe('Style');

    openTab('Templates');
    expect(activeTab()).toBe('Templates');

    // A re-render with the SAME selection must not override that choice.
    view.rerender(<Harness selected={{ path: 'summary' }} />);
    expect(activeTab()).toBe('Templates');

    // A DIFFERENT line is a fresh request for the controls.
    view.rerender(<Harness selected={{ path: 'name' }} />);
    expect(activeTab()).toBe('Style');
  });

  it('stays on Templates when a template is chosen there', async () => {
    // The other direction of the same rule: choosing a template must not bounce
    // the candidate into Design, which is where the previous selection lives.
    const { chosen } = rail({ selected: { path: 'summary' } });
    expect(activeTab()).toBe('Style');

    openTab('Templates');
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('button')
          .filter((b) => b.classList.contains('tcard')).length,
      ).toBeGreaterThan(1),
    );
    fireEvent.click(
      screen
        .getAllByRole('button')
        .filter((b) => b.classList.contains('tcard'))[1],
    );

    expect(chosen).toHaveLength(1);
    expect(activeTab()).toBe('Templates');
  });
});

describe('the document controls', () => {
  it('offers only typefaces from the catalog', () => {
    /*
     * Derived from `DOCUMENT_FONTS` rather than listed here. A hardcoded six
     * meant adding a typeface failed this test for being a new typeface, which
     * says nothing — the claim worth keeping is that the picker offers the
     * catalog and nothing else, whatever the catalog holds. `fonts.spec.ts` is
     * where an entry with no font files behind it is caught.
     */
    rail();
    openTab('Style');
    const options = Array.from(
      within(section('Type')).getByRole('combobox').querySelectorAll('option'),
    ).map((o) => o.textContent);
    expect(options).toEqual(Object.values(DOCUMENT_FONTS).map((f) => f.name));
  });

  it('draws each typeface in its own face', () => {
    // Ten names in the UI font is a list of words; ten names each set in the
    // face it names is a choice a candidate can make by looking.
    rail();
    openTab('Style');
    const options = Array.from(
      within(section('Type')).getByRole('combobox').querySelectorAll('option'),
    );
    /* The face the option is SET in, which is the first family of its stack.
       Compared by name rather than by the whole string: the DOM normalises the
       quoting, so `'TeX Gyre Heros'` comes back as `"TeX Gyre Heros"`. */
    const leading = (stack: string) =>
      (stack.split(',')[0] ?? '').trim().replace(/^['"]|['"]$/g, '');

    for (const [id, font] of Object.entries(DOCUMENT_FONTS)) {
      const option = options.find((o) => o.getAttribute('value') === id);
      expect(
        leading(option?.style.fontFamily ?? ''),
        `${id} is drawn in its own face`,
      ).toBe(font.supplied);
    }
  });

  it('offers only inks from the catalog', () => {
    rail();
    openTab('Style');
    const swatches = screen.getByRole('group', { name: 'Document colour' });
    expect(swatches.querySelectorAll('button')).toHaveLength(
      Object.keys(INK_COLORS).length,
    );
  });

  it('steps the scale without ever leaving the bounds', () => {
    const { styles } = rail();
    fireEvent.click(screen.getByLabelText('Larger text'));
    expect(styles.at(-1)?.scale).toBeGreaterThan(1);
    expect(styles.at(-1)?.scale).toBeLessThanOrEqual(SCALE_MAX);
  });

  it('cannot be pushed past either bound', () => {
    // The control is the only way to change scale, so a disabled control at the
    // bound is what makes an out-of-range document unreachable from the UI.
    const { view } = rail({ style: { scale: SCALE_MAX } });
    expect(screen.getByLabelText('Larger text')).toHaveProperty(
      'disabled',
      true,
    );
    expect(screen.getByLabelText('Smaller text')).toHaveProperty(
      'disabled',
      false,
    );

    view.unmount();
    rail({ style: { scale: SCALE_MIN } });
    expect(screen.getByLabelText('Smaller text')).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('shows the scale as a percentage of the template’s own type', () => {
    rail({ style: { scale: 1.15 } });
    expect(screen.getByText('115%')).toBeTruthy();
  });
});

describe('the whole-document controls', () => {
  it('offers every theme the catalog defines, each described', () => {
    /*
     * The description is no longer drawn under the name — it was four lines of
     * prose about a starting point the candidate is about to overwrite, and the
     * tallest block in the panel. It is the button's accessible NAME now, so a
     * screen reader still hears it and a pointer still gets it on hover, which
     * is what "each described" has to mean once the panel stops printing it.
     */
    rail();
    openTab('Style');
    const themes = within(
      within(section('Base theme')).getByRole('group', { name: 'Base theme' }),
    ).getAllByRole('button');
    expect(themes.map((b) => b.textContent)).toEqual(
      Object.values(THEMES).map((t) => t.name),
    );
    expect(themes.map((b) => b.getAttribute('aria-label'))).toEqual(
      Object.values(THEMES).map((t) => `${t.name} — ${t.description}`),
    );
  });

  it('gives the theme buttons their own ink', () => {
    /*
     * They carried none. The name and description were spans that set a colour;
     * with those gone the `<button>` fell back to the UA's `buttontext` rather
     * than the page's ink, and four named themes rendered as four empty pills.
     * `font: inherit` does not carry colour.
     */
    rail();
    openTab('Style');
    const themes = within(
      within(section('Base theme')).getByRole('group', { name: 'Base theme' }),
    ).getAllByRole('button');
    for (const button of themes) {
      expect(
        button.textContent?.trim().length,
        'the name is drawn',
      ).toBeGreaterThan(0);
    }
    const css = readFileSync(join(RAIL_DIR, 'designer.css'), 'utf8');
    const rule = css.slice(css.indexOf('.theme-card {'));
    expect(rule.slice(0, rule.indexOf('}'))).toMatch(
      /color:\s*var\(--color-text\)/,
    );
  });

  it('folds a section’s explanation away behind one control', () => {
    /*
     * Five paragraphs of prose to eight rows of controls was the panel's real
     * complaint. A disclosure rather than a tooltip: a tooltip is unreachable
     * by touch and gone the moment you move toward what it describes.
     */
    rail();
    openTab('Style');
    const note = within(section('Base theme')).getByRole('button', {
      name: /about base themes/i,
    });
    expect(note.getAttribute('aria-expanded')).toBe('false');
    expect(section('Base theme').textContent).not.toMatch(/starting point/i);

    fireEvent.click(note);
    expect(note.getAttribute('aria-expanded')).toBe('true');
    expect(section('Base theme').textContent).toMatch(/starting point/i);
  });

  it('applies a theme as concrete values, keeping the size scale', () => {
    /*
     * A theme is a starting point, not a mode: it writes values and stores no
     * theme id, so a saved document's appearance never depends on a definition
     * that could change afterwards. The size scale survives because it is how a
     * candidate fits their resume on one page — a decision about THEIR document
     * that a theme has no opinion about.
     */
    const { styles } = rail({ style: { scale: 1.15 } });
    openTab('Style');
    fireEvent.click(screen.getByRole('button', { name: /Modern/ }));

    const next = styles.at(-1);
    expect(next).toMatchObject(THEMES.modern.style);
    expect(next?.scale).toBe(1.15);
    expect(next).not.toHaveProperty('theme');
  });

  it('offers line spacing as named steps, never a measurement', () => {
    const { styles } = rail();
    openTab('Style');
    const spacing = screen.getByRole('group', { name: 'Line spacing' });
    expect(
      Array.from(spacing.querySelectorAll('button')).map((b) => b.textContent),
    ).toEqual(Object.values(DENSITIES).map((d) => d.name));

    fireEvent.click(screen.getByRole('button', { name: 'Roomy' }));
    expect(styles.at(-1)?.density).toBe('roomy');
  });

  it('draws the accent from the same palette as the ink', () => {
    // One vetted set of document colours, not two: the accent IS a document
    // colour, and a second palette would be a second thing to keep honest.
    const { styles } = rail();
    openTab('Style');
    const accent = screen.getByRole('group', { name: 'Accent colour' });
    expect(accent.querySelectorAll('button')).toHaveLength(
      Object.keys(INK_COLORS).length,
    );

    fireEvent.click(accent.querySelector('[aria-label="Navy"]') as HTMLElement);
    expect(styles.at(-1)?.accent).toBe('navy');
  });
});

describe('the selected-line controls', () => {
  it('are absent, and explained, when nothing is selected', () => {
    /*
     * NOT disabled, which is what the toolbar did. The section keeps its
     * heading and says how to reveal its controls — a disabled control teaches
     * that it exists, and that lesson is the one real thing removing it cost.
     */
    rail({ selected: null });
    const line = section('Selected line');
    expect(within(line).queryByLabelText('Bold')).toBeNull();
    expect(within(line).queryByLabelText('Centre')).toBeNull();
    expect(
      within(line).queryByRole('group', { name: 'Line colour' }),
    ).toBeNull();
    expect(within(line).getByText(/click any line/i)).toBeTruthy();
  });

  it('appear with the selection', () => {
    rail({ selected: { path: 'summary' } });
    const line = section('Selected line');
    expect(within(line).getByLabelText('Bold')).toBeTruthy();
    expect(within(line).getByRole('group', { name: 'Line colour' }));
    expect(within(line).queryByText(/click any line/i)).toBeNull();
  });

  it('reflect the selected field’s current formatting', () => {
    rail({ selected: { path: 'summary', bold: true, align: 'center' } });
    expect(screen.getByLabelText('Bold').getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByLabelText('Centre').getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(
      screen.getByLabelText('Align left').getAttribute('aria-pressed'),
    ).toBe('false');
  });

  it('toggle emphasis off when it is already on', () => {
    const { patches } = rail({ selected: { path: 'summary', bold: true } });
    fireEvent.click(screen.getByLabelText('Bold'));
    expect(patches.at(-1)).toEqual({ bold: false });
  });

  it('clear an alignment by pressing the one already active', () => {
    // Clearing returns the line to the template's own alignment, which is not
    // the same as "left" and is not otherwise reachable.
    const { patches } = rail({
      selected: { path: 'summary', align: 'center' },
    });
    fireEvent.click(screen.getByLabelText('Centre'));
    expect(patches.at(-1)).toEqual({ align: undefined });
  });

  it('clear an ink by pressing the one already active', () => {
    const { patches } = rail({ selected: { path: 'summary', ink: 'navy' } });
    fireEvent.click(
      screen
        .getByRole('group', { name: 'Line colour' })
        .querySelector('[aria-label="Navy"]') as HTMLElement,
    );
    expect(patches.at(-1)).toEqual({ ink: undefined });
  });
});

describe('scope is structural, not a matter of labelling', () => {
  it('never puts a document control and a line control in one group', () => {
    /*
     * The defect this change exists to fix: the bar drew `Document` ending in
     * six ink swatches and `Selected line` ending in six ink swatches, adjacent
     * in one strip. Both were already labelled — labelling was the fix that did
     * not work — so the assertion is about STRUCTURE.
     *
     * Deliberately NOT asserting the two rows are never on screen together:
     * with a line selected they both are, and the neater claim would be false.
     */
    rail({ selected: { path: 'summary' } });
    const document_ = screen.getByRole('group', { name: 'Document colour' });
    const line = screen.getByRole('group', { name: 'Line colour' });

    expect(document_.closest('section')).not.toBe(line.closest('section'));
    expect(document_.closest('section')?.getAttribute('aria-label')).toBe(
      'Type',
    );
    expect(line.closest('section')?.getAttribute('aria-label')).toBe(
      'Selected line',
    );
  });
});

/**
 * Linking a line.
 *
 * The control is what makes "GitHub" reach an employer as something they can
 * follow rather than a word to retype, so these hold the two properties that
 * decide whether anyone finds it and whether it can be trusted.
 */
describe('a line is formatted here, and linked on the link', () => {
  it('offers no link control', () => {
    /*
     * It used to lead this section, on the argument that a link is CONTENT
     * where emphasis and colour are decoration. That argument is the reason it
     * is gone: a link IS content, so it belongs to the resume's `links[]` and is
     * edited on the link itself. A second way to attach an address — to
     * arbitrary selected text, stored as a per-field format — was two answers
     * to one question, and the two could disagree about the same field.
     */
    rail({ selected: { path: 'summary' } });
    expect(screen.queryByLabelText('Link address for this line')).toBeNull();
    const line = section('Selected line');
    expect(
      within(line).queryAllByText(/^Link$/),
      'no row is labelled Link',
    ).toHaveLength(0);
  });

  it('invites formatting, and does not promise linking', () => {
    // Copy that offered something the panel no longer does would send a
    // candidate looking for a control that is not there.
    rail({ selected: null });
    expect(section('Selected line').textContent).not.toMatch(/link/i);
  });

  it('still formats the line', () => {
    // A narrowing, not a removal of the panel.
    rail({ selected: { path: 'summary' } });
    fireEvent.click(screen.getByLabelText('Bold'));
    expect(patches).toContainEqual({ bold: true });
  });
});
