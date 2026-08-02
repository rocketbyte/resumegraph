import { gapAnalystMessages, writerMessages } from './prompts.js';
import { sampleGapReport, sampleJobSpec } from './testing/fake-llm.js';

const answers = [
  {
    requirement_id: 'terraform',
    question: 'Have you provisioned infrastructure with Terraform?',
    answer: 'Yes — two years across ~40 services.',
  },
];

/** All user content the writer receives, across the cache-split messages. */
const writerUserTurn = () =>
  writerMessages(sampleJobSpec, sampleGapReport, answers, 'RESUME TEXT')
    .filter((m) => m.role === 'user')
    .map((m) => m.content)
    .join('\n\n');

/**
 * The writer is the most expensive call in the run (Opus-tier, largest output),
 * so anything sent to it twice is paid for twice. See `llm-cost-optimization`.
 */
describe('writer prompt carries no duplicated context', () => {
  it('omits resume_proof — the writer already has the full resume', () => {
    const proof = sampleGapReport.matches[0].resume_proof;
    expect(proof.length).toBeGreaterThan(0); // guard: the fixture must exercise this
    expect(writerUserTurn()).not.toContain(proof);
  });

  it('carries each gap question exactly once, in the answers block', () => {
    const question = sampleGapReport.matches[1].question;
    const occurrences = writerUserTurn().split(question).length - 1;
    expect(occurrences).toBe(1);
  });

  it('still tells the writer which requirements are weak', () => {
    const turn = writerUserTurn();
    for (const m of sampleGapReport.matches) {
      expect(turn).toContain(m.requirement_id);
    }
    expect(turn).toContain('"evidence":"none"');
  });

  it('still carries every answer with its requirement id', () => {
    const turn = writerUserTurn();
    expect(turn).toContain(answers[0].answer);
    expect(turn).toContain(`[${answers[0].requirement_id}]`);
  });
});

describe('embedded JSON is serialized compactly', () => {
  it('spends no tokens on indentation', () => {
    for (const turn of [
      writerUserTurn(),
      gapAnalystMessages(sampleJobSpec, 'RESUME TEXT')
        .filter((m) => m.role === 'user')
        .map((m) => m.content)
        .join('\n\n'),
    ]) {
      // Indented JSON would produce `{\n  "` / `,\n    "` runs.
      expect(turn).not.toMatch(/[{[,]\n\s+"/);
    }
  });
});

/**
 * Caching is a prefix match, so ordering decides what is reusable. One candidate
 * tailors ONE resume to MANY postings — the resume must lead, or nothing about it
 * is ever cacheable no matter where the breakpoint sits.
 */
describe('stable content leads and declares the cache boundary', () => {
  for (const [label, build] of [
    ['gap_analyst', () => gapAnalystMessages(sampleJobSpec, 'RESUME TEXT')],
    [
      'writer',
      () =>
        writerMessages(sampleJobSpec, sampleGapReport, answers, 'RESUME TEXT'),
    ],
  ] as const) {
    it(`${label}: resume precedes posting-specific content`, () => {
      const user = build().filter((m) => m.role === 'user');
      expect(user[0].content).toContain('RESUME TEXT');
      expect(user[0].cacheBreakpoint).toBe(true);
      // Everything that varies per posting comes after the boundary.
      const afterBoundary = user
        .slice(1)
        .map((m) => m.content)
        .join('\n');
      expect(afterBoundary).toContain(sampleJobSpec.title);
      expect(user[0].content).not.toContain(sampleJobSpec.title);
    });
  }
});

describe('the analyze contract is unaffected by prompt projection', () => {
  it('does not mutate the gap report it was given', () => {
    const before = JSON.stringify(sampleGapReport);
    writerMessages(sampleJobSpec, sampleGapReport, answers, 'RESUME TEXT');
    expect(JSON.stringify(sampleGapReport)).toBe(before);
    expect(sampleGapReport.matches[0].resume_proof.length).toBeGreaterThan(0);
  });
});
