import { fireEvent, render, screen } from '@testing-library/react';
import {
  INK_COLORS,
  SCALE_MAX,
  SCALE_MIN,
  type DocumentStyle,
  type FieldFormat,
} from '@cvgs/core';
import { FormatToolbar } from './FormatToolbar.js';

/**
 * The toolbar.
 *
 * Two properties are worth defending: it cannot express anything outside the
 * catalog, and it never acts on an invisible target.
 */

const STYLE: DocumentStyle = { font: 'helvetica', ink: 'ink', scale: 1 };

function toolbar(
  overrides: {
    style?: Partial<DocumentStyle>;
    selected?: FieldFormat | null;
  } = {},
) {
  const styles: DocumentStyle[] = [];
  const patches: Partial<Omit<FieldFormat, 'path'>>[] = [];
  render(
    <FormatToolbar
      style={{ ...STYLE, ...overrides.style }}
      onStyleChange={(s) => styles.push(s)}
      selected={overrides.selected === undefined ? null : overrides.selected}
      onFieldChange={(p) => patches.push(p)}
    />,
  );
  return { styles, patches };
}

describe('the document controls', () => {
  it('offers only typefaces from the catalog', () => {
    toolbar();
    const options = Array.from(
      screen.getByRole('combobox').querySelectorAll('option'),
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
    toolbar();
    const swatches = screen.getByRole('group', { name: 'Document colour' });
    expect(swatches.querySelectorAll('button')).toHaveLength(
      Object.keys(INK_COLORS).length,
    );
  });

  it('steps the scale without ever leaving the bounds', () => {
    const { styles } = toolbar();
    fireEvent.click(screen.getByLabelText('Larger text'));
    expect(styles.at(-1)?.scale).toBeGreaterThan(1);
    expect(styles.at(-1)?.scale).toBeLessThanOrEqual(SCALE_MAX);
  });

  it('cannot be pushed past either bound', () => {
    // The control is the only way to change scale, so a disabled control at the
    // bound is what makes an out-of-range document unreachable from the UI.
    toolbar({ style: { scale: SCALE_MAX } });
    expect(screen.getByLabelText('Larger text')).toHaveProperty(
      'disabled',
      true,
    );
    screen.getByLabelText('Smaller text');

    render(
      <FormatToolbar
        style={{ ...STYLE, scale: SCALE_MIN }}
        onStyleChange={() => undefined}
        selected={null}
        onFieldChange={() => undefined}
      />,
    );
    expect(screen.getAllByLabelText('Smaller text').at(-1)).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('shows the scale as a percentage of the template’s own type', () => {
    toolbar({ style: { scale: 1.15 } });
    expect(screen.getByText('115%')).toBeTruthy();
  });
});

describe('the selected-line controls', () => {
  it('are disabled when nothing is selected', () => {
    toolbar({ selected: null });
    expect(screen.getByLabelText('Bold')).toHaveProperty('disabled', true);
    expect(screen.getByLabelText('Centre')).toHaveProperty('disabled', true);
    expect(screen.getByText('Select a line')).toBeTruthy();
  });

  it('reflect the selected field’s current formatting', () => {
    toolbar({ selected: { path: 'summary', bold: true, align: 'center' } });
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
    const { patches } = toolbar({ selected: { path: 'summary', bold: true } });
    fireEvent.click(screen.getByLabelText('Bold'));
    expect(patches.at(-1)).toEqual({ bold: false });
  });

  it('clear an alignment by pressing the one already active', () => {
    // Clearing returns the line to the template's own alignment, which is not
    // the same as "left" and is not otherwise reachable.
    const { patches } = toolbar({
      selected: { path: 'summary', align: 'center' },
    });
    fireEvent.click(screen.getByLabelText('Centre'));
    expect(patches.at(-1)).toEqual({ align: undefined });
  });

  it('clear an ink by pressing the one already active', () => {
    const { patches } = toolbar({ selected: { path: 'summary', ink: 'navy' } });
    fireEvent.click(
      screen
        .getByRole('group', { name: 'Line colour' })
        .querySelector('[aria-label="Navy"]') as HTMLElement,
    );
    expect(patches.at(-1)).toEqual({ ink: undefined });
  });
});
