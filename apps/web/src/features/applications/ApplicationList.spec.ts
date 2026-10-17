import { describe, expect, it } from 'vitest';
import type { ApplicationSummary } from '@cvgs/core';
import { compareRows } from './ApplicationList.js';

const row = (over: Partial<ApplicationSummary>): ApplicationSummary => ({
  id: 'a',
  title: 'Analyst',
  company: 'Acme',
  tags: [],
  documents: [],
  stage: 'saved',
  stage_history: [],
  version: 1,
  created_at: '2026-10-01T00:00:00.000Z',
  updated_at: '2026-10-01T00:00:00.000Z',
  ...over,
});

describe('sorting the list', () => {
  it('puts rows without a value last, whichever way the column runs', () => {
    const rows = [
      row({ id: 'none' }),
      row({ id: 'early', applied_at: '2026-10-02T00:00:00.000Z' }),
      row({ id: 'late', applied_at: '2026-10-09T00:00:00.000Z' }),
    ];
    const order = (dir: 'asc' | 'desc') =>
      [...rows]
        .sort((a, b) => compareRows(a, b, 'applied', dir))
        .map((r) => r.id);
    expect(order('asc')).toEqual(['early', 'late', 'none']);
    expect(order('desc')).toEqual(['late', 'early', 'none']);
  });

  it('compares asks within a currency and period, never across them', () => {
    const eur = row({
      id: 'eur',
      compensation: { currency: 'EUR', period: 'year', asked: 90_000 },
    });
    const usdLow = row({
      id: 'usd-low',
      compensation: { currency: 'USD', period: 'year', asked: 50_000 },
    });
    const usdHigh = row({
      id: 'usd-high',
      compensation: { currency: 'USD', period: 'year', asked: 150_000 },
    });
    const sorted = [usdHigh, eur, usdLow]
      .sort((a, b) => compareRows(a, b, 'asked', 'asc'))
      .map((r) => r.id);
    // Grouped by currency first: the USD rows stay together, in order.
    expect(sorted.indexOf('usd-low')).toBe(sorted.indexOf('usd-high') - 1);
  });

  it('orders stages along the pipeline, closed ones after', () => {
    const sorted = [
      row({ id: 'r', stage: 'rejected' }),
      row({ id: 'o', stage: 'offer' }),
      row({ id: 's', stage: 'saved' }),
    ]
      .sort((a, b) => compareRows(a, b, 'stage', 'asc'))
      .map((r) => r.id);
    expect(sorted).toEqual(['s', 'o', 'r']);
  });
});
