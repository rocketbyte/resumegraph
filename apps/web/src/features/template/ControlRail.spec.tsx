import { fireEvent, render, screen, within } from '@testing-library/react';
import {
  DOCUMENT_FONTS,
  SCALE_MAX,
  THEMES,
  resolveTemplates,
  type DocumentStyle,
  type FieldFormat,
} from '@resumegraph/core';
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

describe('the tab follows the selection', () => {
  it('opens Style when a line is selected', () => {
    const { view } = rail();
    expect(activeTab()).toBe('Templates');

    view.rerender(<Harness selected={{ path: 'summary' }} />);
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
});

describe('the document controls', () => {
  it('offers only typefaces from the catalog, and finds one by name', async () => {
    /*
     * Derived from `DOCUMENT_FONTS` rather than listed here. A hardcoded six
     * meant adding a typeface failed this test for being a new typeface, which
     * says nothing — the claim worth keeping is that the picker offers the
     * catalog and nothing else, whatever the catalog holds. `fonts.spec.ts` is
     * where an entry with no font files behind it is caught.
     */
    const { styles } = rail();
    openTab('Style');
    fireEvent.click(screen.getByRole('button', { name: /^Body font:/ }));
    const list = await screen.findByRole('listbox', { name: 'Body font' });
    const options = within(list)
      .getAllByRole('option')
      .map((o) => o.textContent);
    expect(options.sort()).toEqual(
      Object.values(DOCUMENT_FONTS)
        .map((f) => f.name)
        .sort(),
    );

    fireEvent.change(screen.getByRole('combobox', { name: 'Search fonts' }), {
      target: { value: 'garam' },
    });
    fireEvent.click(within(list).getByRole('option', { name: 'Garamond' }));
    expect(styles.at(-1)?.font).toBe('garamond');
  });

  it('stores a typographic preset only once chosen, and Default removes it', () => {
    /*
     * The guarantee behind every preset: a document that chose none is drawn
     * by its template alone, so returning to Default must leave no key behind
     * rather than store the template's value as if it were a choice.
     */
    const { styles } = rail({ style: { headingCase: 'upper' } });
    openTab('Style');
    const letterSpacing = within(section('Spacing')).getByRole('group', {
      name: 'Letter spacing',
    });
    fireEvent.click(
      within(letterSpacing).getByRole('button', { name: 'Wide' }),
    );
    expect(styles.at(-1)).toMatchObject({ tracking: 'wide' });

    const headingCase = within(section('Typography')).getByRole('group', {
      name: 'Heading case',
    });
    fireEvent.click(
      within(headingCase).getByRole('button', { name: 'Default' }),
    );
    expect(styles.at(-1)).not.toHaveProperty('headingCase');
  });

  it('steps the scale without ever leaving the bounds', () => {
    const { styles } = rail();
    fireEvent.click(screen.getByLabelText('Larger text'));
    expect(styles.at(-1)?.scale).toBeGreaterThan(1);
    expect(styles.at(-1)?.scale).toBeLessThanOrEqual(SCALE_MAX);
  });
});

describe('the whole-document controls', () => {
  it('applies a theme as concrete values, keeping the size scale', async () => {
    /*
     * A theme is a starting point, not a mode: it writes values and stores no
     * theme id, so a saved document's appearance never depends on a definition
     * that could change afterwards. The size scale survives because it is how a
     * candidate fits their resume on one page — a decision about THEIR document
     * that a theme has no opinion about.
     */
    const { styles } = rail({ style: { scale: 1.15 } });
    openTab('Style');
    fireEvent.click(screen.getByRole('button', { name: /^Theme:/ }));
    fireEvent.click(await screen.findByRole('option', { name: /Modern/ }));

    const next = styles.at(-1);
    expect(next).toMatchObject(THEMES.modern.style);
    expect(next?.scale).toBe(1.15);
    expect(next).not.toHaveProperty('theme');
  });
});

describe('the selected-line controls', () => {
  it('reflect the selected field’s current formatting', () => {
    rail({ selected: { path: 'summary', bold: true, align: 'center' } });
    expect(screen.getByLabelText('Bold').getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByLabelText('Center').getAttribute('aria-pressed')).toBe(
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
});
