import type {
  ApplicationSource,
  ApplicationStage,
  PayPeriod,
  WorkMode,
} from '@resumegraph/core';
import { formatCurrency } from '../../i18n/index.js';
import { m } from '../../i18n/index.js';
import type { ColumnId, SalaryFigure } from './board.js';

export const stageLabel = (stage: ApplicationStage | ColumnId): string =>
  ({
    saved: m.track_stage_saved,
    applied: m.track_stage_applied,
    screening: m.track_stage_screening,
    interviewing: m.track_stage_interviewing,
    offer: m.track_stage_offer,
    accepted: m.track_stage_accepted,
    rejected: m.track_stage_rejected,
    withdrawn: m.track_stage_withdrawn,
    no_response: m.track_stage_no_response,
    closed: m.track_stage_closed,
  })[stage]();

export const workModeLabel = (mode: WorkMode): string =>
  ({
    onsite: m.track_work_onsite,
    hybrid: m.track_work_hybrid,
    remote: m.track_work_remote,
  })[mode]();

export const sourceLabel = (source: ApplicationSource): string =>
  ({
    job_board: m.track_source_job_board,
    company_site: m.track_source_company_site,
    referral: m.track_source_referral,
    recruiter: m.track_source_recruiter,
    network: m.track_source_network,
    other: m.track_source_other,
  })[source]();

export const periodLabel = (period: PayPeriod): string =>
  ({
    year: m.track_period_year,
    month: m.track_period_month,
    hour: m.track_period_hour,
  })[period]();

/** "€78K" — compact, because a card is narrow and the figure is a glance. */
const compact = (amount: number, currency: string) =>
  formatCurrency(amount, currency, {
    notation: 'compact',
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });

export function salaryText(figure: SalaryFigure): string {
  if (figure.kind === 'asked') {
    return m.track_salary_asked({
      amount: compact(figure.amount, figure.currency),
    });
  }
  const { min, max, currency } = figure;
  if (min !== undefined && max !== undefined && min !== max) {
    return `${compact(min, currency)}–${compact(max, currency)}`;
  }
  return compact(min ?? max ?? 0, currency);
}
