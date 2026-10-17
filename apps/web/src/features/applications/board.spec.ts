import { describe, expect, it } from 'vitest';
import type { ApplicationSummary } from '@cvgs/core';
import {
  daysInStage,
  groupForBoard,
  isQuiet,
  matchesSearch,
  monogramHue,
  salaryFigure,
} from './board.js';

const now = new Date('2026-10-16T12:00:00.000Z');

function item(over: Partial<ApplicationSummary> = {}): ApplicationSummary {
  return {
    id: 'a',
    title: 'Data Analyst',
    company: 'Acme',
    tags: [],
    documents: [],
    stage: 'applied',
    stage_history: [
      { stage: 'saved', at: '2026-09-20T09:00:00.000Z' },
      { stage: 'applied', at: '2026-10-01T09:00:00.000Z' },
    ],
    version: 2,
    created_at: '2026-09-20T09:00:00.000Z',
    updated_at: '2026-10-01T09:00:00.000Z',
    ...over,
  };
}

describe('the board', () => {
  it('puts closed stages in one column and orders each by latest activity', () => {
    const board = groupForBoard([
      item({ id: 'old', updated_at: '2026-10-01T00:00:00.000Z' }),
      item({ id: 'new', updated_at: '2026-10-10T00:00:00.000Z' }),
      item({ id: 'no', stage: 'rejected' }),
      item({ id: 'gone', stage: 'no_response' }),
    ]);
    expect(board.applied.map((i) => i.id)).toEqual(['new', 'old']);
    expect(board.closed.map((i) => i.id).sort()).toEqual(['gone', 'no']);
    expect(board.saved).toEqual([]);
  });

  it('counts days from the last stage entry and flags a quiet application', () => {
    expect(daysInStage(item(), now)).toBe(15);
    expect(isQuiet(item(), now)).toBe(true);
    expect(isQuiet(item({ stage: 'interviewing' }), now)).toBe(false);
    expect(
      isQuiet(
        item({
          stage_history: [{ stage: 'applied', at: '2026-10-10T09:00:00.000Z' }],
        }),
        now,
      ),
    ).toBe(false);
  });

  it('searches role, company and tags without regard to case or accents', () => {
    const app = item({ company: 'Telefónica', tags: ['fintech'] });
    expect(matchesSearch(app, 'telefonica')).toBe(true);
    expect(matchesSearch(app, 'FINTECH')).toBe(true);
    expect(matchesSearch(app, 'analyst')).toBe(true);
    expect(matchesSearch(app, 'designer')).toBe(false);
    expect(matchesSearch(app, '  ')).toBe(true);
  });

  it('shows the ask when recorded, else the posted range', () => {
    expect(
      salaryFigure(
        item({
          compensation: {
            currency: 'EUR',
            period: 'year',
            posted_min: 70_000,
            posted_max: 80_000,
            asked: 78_000,
          },
        }),
      ),
    ).toEqual({ kind: 'asked', amount: 78_000, currency: 'EUR' });
    expect(
      salaryFigure(
        item({
          compensation: { currency: 'USD', period: 'year', posted_max: 90_000 },
        }),
      ),
    ).toEqual({ kind: 'range', min: undefined, max: 90_000, currency: 'USD' });
    expect(
      salaryFigure(item({ compensation: { currency: 'USD', period: 'year' } })),
    ).toBeNull();
  });

  it('gives a company the same tint every time', () => {
    expect(monogramHue('Acme')).toBe(monogramHue('ACME'));
    expect(monogramHue('Acme')).not.toBe(monogramHue('Globex'));
  });
});
