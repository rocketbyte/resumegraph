import { DEFAULT_TEMPLATE_ID } from '@resumekit/schema';
import type { RunRecord } from './ports/run-store.js';
import { documentTitle, toRunSummary } from './run-summary.js';
import { DocumentNameSchema } from './runs-contract.js';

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
    /*
     * `name` does NOT pass that test, and is listed anyway.
     *
     * It is candidate-authored free text — the first field here that is not an
     * id, an enum, a date or a number — so unlike every field above it, nothing
     * about its SHAPE keeps the summary-only guarantee. What keeps it is that
     * the guarantee is about resume text and interview answers, and a title the
     * candidate typed is neither; a list cannot show a name it is not given,
     * and the alternative was three cards reading "Untitled resume".
     *
     * What it costs is stated where it is paid: bounded by
     * `DocumentNameSchema`, deleted with the run, and never a span attribute
     * (`trace-shape.spec.ts`). This assertion failing when the field arrived is
     * the guard working — the decision is recorded here, not waved through.
     *
     * `archived_at` passes on shape: a date saying when the owner put the
     * document away, which is how the library filters without a second request.
     *
     * `unattended` passes on shape (one literal). `job_label` is free text, but
     * it names the JOB — the tracker's title and company for the posting — not
     * the candidate: the same class of fact as `target_role` above, bounded to
     * 200 characters and deleted with the run. It lets the app say which
     * resume is being written in the background before the posting is
     * analyzed (#171).
     */
    expect(Object.keys(summary).sort()).toEqual([
      'archived_at',
      'created_at',
      'job_label',
      'match_score',
      'match_score_after',
      'name',
      'origin',
      'run_id',
      'status',
      'target_role',
      'template_id',
      'unattended',
    ]);
  });
});

/**
 * What a document is CALLED, decided in one place.
 *
 * The library card, the editor header and the search box all ask this question,
 * and before there was one answer to it the card derived its own — which is how
 * a resume started from a blank page came to be called "Tailored resume".
 */
describe('documentTitle', () => {
  /* Deliberately not `toLocaleDateString`: the point of the parameter is that
     core does no formatting, so the test supplies a formatter that is obvious
     on sight and cannot drift with the machine's locale. */
  const fmt = (iso: string) => iso.slice(0, 10);

  it('uses the name its owner gave it', () => {
    expect(
      documentTitle(
        {
          name: 'Acme, second attempt',
          target_role: 'Staff SRE',
          origin: 'tailored',
          created_at: '2026-09-11T10:00:00.000Z',
        },
        fmt,
      ),
    ).toBe('Acme, second attempt');
  });

  it('falls back to the role a tailored document was written for', () => {
    expect(
      documentTitle(
        {
          target_role: 'Staff SRE',
          origin: 'tailored',
          created_at: '2026-09-11T10:00:00.000Z',
        },
        fmt,
      ),
    ).toBe('Staff SRE');
  });

  /*
   * The case this change exists for. "Untitled resume" was the title of every
   * such document forever, so three of them were three identical cards.
   */
  it('dates an unnamed document started from a blank page', () => {
    expect(
      documentTitle(
        { origin: 'scratch', created_at: '2026-09-11T10:00:00.000Z' },
        fmt,
      ),
    ).toBe('Resume — 2026-09-11');
  });

  /*
   * A posting that parsed without a title. It really was tailored, so it keeps
   * saying so — dating it would file it with the blank pages it is not one of.
   */
  it('keeps calling a tailored document tailored when its role did not parse', () => {
    expect(
      documentTitle(
        { origin: 'tailored', created_at: '2026-09-11T10:00:00.000Z' },
        fmt,
      ),
    ).toBe('Tailored resume');
  });

  /* Absent `origin` predates the field, and every document was tailored then. */
  it('treats a document with no stated origin as tailored', () => {
    expect(documentTitle({ created_at: '2026-09-11T10:00:00.000Z' }, fmt)).toBe(
      'Tailored resume',
    );
  });
});

/**
 * The bound on the one free-text field a listing carries.
 */
describe('DocumentNameSchema', () => {
  it('trims what it stores', () => {
    expect(DocumentNameSchema.parse('  My resume  ')).toBe('My resume');
  });

  it('refuses a name that is only whitespace', () => {
    expect(DocumentNameSchema.safeParse('   ').success).toBe(false);
  });

  it('refuses a name past the cap', () => {
    expect(DocumentNameSchema.safeParse('x'.repeat(81)).success).toBe(false);
    expect(DocumentNameSchema.safeParse('x'.repeat(80)).success).toBe(true);
  });

  /* A title is one line. A newline would break the card it renders in. */
  it('refuses control characters', () => {
    expect(DocumentNameSchema.safeParse('Two\nlines').success).toBe(false);
  });

  /* A bidi override could reorder the text printed AROUND the title. */
  it('refuses bidi overrides', () => {
    expect(DocumentNameSchema.safeParse('resume\u202Efdp.exe').success).toBe(
      false,
    );
  });

  /* Not an attack — it is how a great many ordinary emoji are spelled. */
  it('accepts a zero-width joiner', () => {
    expect(DocumentNameSchema.safeParse('Family resume 👨‍👩‍👧').success).toBe(true);
  });
});
