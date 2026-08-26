import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  DENSITIES,
  INK_COLORS,
  SCALE_MAX,
  SCALE_MIN,
  THEMES,
  resolveTemplates,
  type DocumentStyle,
  type FieldFormat,
} from '@cvgs/core';
import { ControlRail } from './ControlRail.js';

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
    rail();
    openTab('Style');
    const options = Array.from(
      within(section('Type')).getByRole('combobox').querySelectorAll('option'),
    ).map((o) => o.textContent);
    expect(options).toEqual([
      'Helvetica',
      'Arial',
      'Calibri',
      'Georgia',
      'Garamond',
      'Times',
    ]);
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
    rail();
    openTab('Style');
    const themes = within(section('Base theme')).getAllByRole('button');
    expect(themes.map((b) => b.textContent)).toEqual(
      Object.values(THEMES).map((t) => `${t.name}${t.description}`),
    );
  });

  it('applies a theme as concrete values, keeping the size scale', () => {
    /*
     * A theme is a starting point, not a mode: it writes values and stores no
     * theme id, so a saved document's appearance never depends on a definition
     * that could change afterwards. The size scale survives because it is how a
     * candidate fits their résumé on one page — a decision about THEIR document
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
describe('the link control', () => {
  it('is the first control on a selected line', () => {
    /*
     * Order is the whole discoverability story here. A link is CONTENT; bold,
     * align and colour are decoration — and last in the list this was the one
     * control nobody scrolled to.
     */
    rail({ selected: { path: 'summary' } });
    const line = section('Selected line');
    const labels = within(line)
      .getAllByText(/^(Link|Emphasis|Align|Colour)$/)
      .map((el) => el.textContent);
    expect(labels[0]).toBe('Link');
  });

  it('advertises itself before anything is selected', () => {
    rail({ selected: null });
    // The invitation names linking, not just formatting.
    expect(section('Selected line').textContent).toMatch(/link/i);
  });

  it('refuses a target that could not safely be linked', () => {
    rail({ selected: { path: 'summary' } });
    const field = screen.getByLabelText('Link address for this line');

    fireEvent.change(field, { target: { value: 'javascript:alert(1)' } });
    fireEvent.blur(field);

    // Refused VISIBLY, and never handed to the document.
    expect(patches).toEqual([]);
    expect(screen.getByRole('alert').textContent).toMatch(/https/i);
  });

  it('accepts a real address', () => {
    rail({ selected: { path: 'summary' } });
    const field = screen.getByLabelText('Link address for this line');

    fireEvent.change(field, { target: { value: 'https://github.com/ada' } });
    fireEvent.blur(field);

    expect(patches).toContainEqual({ href: 'https://github.com/ada' });
  });

  it('clears the link when the address is emptied', () => {
    rail({ selected: { path: 'summary', href: 'https://github.com/ada' } });
    const field = screen.getByLabelText('Link address for this line');

    fireEvent.change(field, { target: { value: '' } });
    fireEvent.blur(field);

    // Undefined, not an empty string: the field carries no link at all.
    expect(patches).toContainEqual({ href: undefined });
  });
});
