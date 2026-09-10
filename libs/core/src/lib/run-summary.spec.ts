import { DEFAULT_TEMPLATE_ID } from './template.js';
import type { RunRecord } from './ports/run-store.js';
import { toRunSummary } from './run-summary.js';

/**
 * The listing's projection, and the promise it makes.
 *
 * `toRunSummary` is the one place a listing's shape is decided, which is why
 * every `RunStore` adapter routes through it. Two things are worth a test: that
 * the template survives the projection so the library can draw each resume as
 * the document it is, and that nothing else does.
 */
const record = (over: Partial<RunRecord> = {}): RunRecord => ({
  run_id: 'run-1',
  owner_id: 'uid-1',
  resume_text: 'Alex Moreno — Staff Engineer at Acme, 2021–2025.',
  job_text: 'Senior Backend Engineer at Globex.',
  status: 'done',
  created_at: '2026-08-18T10:00:00.000Z',
  updated_at: '2026-08-18T10:00:00.000Z',
  ...over,
});

describe('toRunSummary', () => {
  it('carries the template the owner chose to present the resume in', () => {
    const summary = toRunSummary(
      record({
        presentation: {
          template_id: 'cobalt',
          edits: [],
          updated_at: '2026-08-18T11:00:00.000Z',
        },
      }),
    );

    expect(summary.template_id).toBe('cobalt');
  });

  it('omits the template for a resume nobody has designed', () => {
    // Absent, NOT the default. The reader substitutes the default when it draws
    // one; a projection that guessed here would make "never chosen" and "chose
    // Harvard" indistinguishable on the wire.
    const summary = toRunSummary(record());

    expect(summary.template_id).toBeUndefined();
    expect(summary.template_id).not.toBe(DEFAULT_TEMPLATE_ID);
  });

  it('carries no resume text, answers or edits', () => {
    /*
     * The requirement, not a nicety: a listing must never widen PII exposure.
     * Asserted over the SERIALIZED summary rather than field by field, because
     * the failure this guards against is a field nobody thought to check.
     */
    const summary = toRunSummary(
      record({
        answers: [
          {
            requirement_id: 'req-1',
            question: 'Who led the payments migration?',
            answer: 'I led the migration myself.',
          },
        ],
        presentation: {
          template_id: 'harvard',
          edits: [
            {
              kind: 'set',
              path: 'summary',
              value: 'Ten years shipping payments.',
            },
          ],
          updated_at: '2026-08-18T11:00:00.000Z',
        },
      }),
    );

    const wire = JSON.stringify(summary);
    expect(wire).not.toContain('Alex Moreno');
    expect(wire).not.toContain('I led the migration myself.');
    expect(wire).not.toContain('Ten years shipping payments.');
    /*
     * `origin` passes the same test `template_id` did, and is listed here for
     * the same reason the list exists: a field is added to a listing on
     * purpose, never by arriving.
     *
     * It is one of two literal values describing how the document was MADE —
     * against a posting, or from a blank page. It says nothing about the
     * candidate, and every owner who started the same way shares the value, so
     * nothing about either is learnable from it.
     */
    expect(Object.keys(summary).sort()).toEqual([
      'created_at',
      'match_score',
      'match_score_after',
      'origin',
      'run_id',
      'status',
      'target_role',
      'template_id',
    ]);
  });
});
