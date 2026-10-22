import { describe, expect, it } from 'vitest';
import { csvCell } from './exportCsv';

describe('csvCell', () => {
  it('quotes separators, quotes and line breaks', () => {
    expect(csvCell('Acme, Inc.')).toBe('"Acme, Inc."');
    expect(csvCell('the "best" team')).toBe('"the ""best"" team"');
    expect(csvCell('two\nlines')).toBe('"two\nlines"');
  });

  it('never lets a value run as a spreadsheet formula', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+1 555')).toBe("'+1 555");
    expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)");
  });
});
