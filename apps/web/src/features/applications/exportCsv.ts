import type { ApplicationSummary } from '@resumegraph/core';
import { m } from '../../i18n/index.js';
import { stageLabel } from './labels.js';

/**
 * One cell, safe for a spreadsheet. Quoted when it holds a separator, a quote
 * or a line break; and a value that opens like a formula (`=`, `+`, `-`, `@`,
 * a tab or a carriage return) is prefixed with an apostrophe, so a company
 * named "=HYPERLINK(…)" opens as text rather than running.
 */
export function csvCell(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return '';
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const day = (iso: string | undefined) => (iso ? iso.slice(0, 10) : '');

/** The applications as CSV, one row each, in the order given. */
export function applicationsCsv(items: readonly ApplicationSummary[]): string {
  const header = [
    m.track_col_role(),
    m.track_form_company(),
    m.track_col_stage(),
    m.track_fact_location(),
    m.track_fact_link(),
    m.track_col_applied(),
    m.track_fact_deadline(),
    m.track_col_posted(),
    m.track_col_asked(),
    m.track_form_currency(),
    m.track_col_activity(),
  ];
  const rows = items.map((item) => {
    const c = item.compensation;
    const posted = [c?.posted_min, c?.posted_max]
      .filter((v) => v !== undefined)
      .join('–');
    return [
      item.title,
      item.company,
      stageLabel(item.stage),
      item.location,
      item.posting_url,
      day(item.applied_at),
      day(item.deadline),
      posted,
      c?.asked,
      c ? `${c.currency}/${c.period}` : '',
      day(item.updated_at),
    ];
  });
  /* A byte-order mark, so a spreadsheet reads accents and symbols as UTF-8. */
  return (
    '﻿' +
    [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
  );
}
