import type { Reservation, UsageMeter } from '@resumegraph/core';
import type { ReportFailure } from '../failures.js';

/**
 * Return an allowance after the work it paid for failed. A failed release is
 * reported and never thrown: it must not replace the answer the route is
 * already giving (a `502`, a `409`, an SSE error) with an unexplained `500`.
 */
export async function releaseReservation(
  deps: { meter: Pick<UsageMeter, 'release'>; reportFailure: ReportFailure },
  reservation: Reservation,
  context: { ownerId: string; subjectId?: string },
): Promise<void> {
  try {
    await deps.meter.release(reservation);
  } catch (error) {
    await deps.reportFailure(error, { process: 'meter.release', ...context });
  }
}
