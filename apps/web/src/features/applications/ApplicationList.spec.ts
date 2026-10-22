import { describe, expect, it } from 'vitest';
import type { ApplicationSummary } from '@resumegraph/core';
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
});
