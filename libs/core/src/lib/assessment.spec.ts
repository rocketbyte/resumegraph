import { describe, expect, it } from 'vitest';
import {
  applyAttempt,
  assessmentTopics,
  listAssessmentTopics,
  scoreByLevel,
  toPublishedScores,
  topicKey,
  topicSlug,
  verdictBand,
  type AssessmentResult,
  type Score,
} from './assessment.js';

const skills = (...groups: string[][]) => ({
  skills: groups.map((items, i) => ({ category: `g${i}`, items })),
});

const score = (percent: number, taken_at = '2027-03-01T00:00:00Z'): Score => ({
  score: Math.round((percent / 100) * 12),
  total: 12,
  percent,
  taken_at,
  duration_s: 600,
});

const attempt = (attempt_id: string, s: Score) => ({
  owner_id: 'u1',
  topic_key: 'kubernetes',
  topic: 'Kubernetes',
  attempt_id,
  score: s,
});

describe('assessmentTopics', () => {
  it('takes every skill once, by its first spelling, without sentences', () => {
    const topics = assessmentTopics(
      skills(
        ['TypeScript', ' typescript ', 'Kubernetes', ''],
        ['Kubérnetes', 'x'.repeat(61), 'Node.js'],
      ),
    );
    expect(topics.map((t) => t.topic)).toEqual([
      'TypeScript',
      'Kubernetes',
      'Node.js',
    ]);
  });

  it('keeps C, C++ and C# apart', () => {
    const slugs = assessmentTopics(skills(['C', 'C++', 'C#'])).map(
      (t) => t.slug,
    );
    expect(slugs).toEqual(['c', 'c-plus-plus', 'c-sharp']);
  });

  it('gives a name in another script an address', () => {
    expect(topicSlug(topicKey('日本語'))).toMatch(/^t-[0-9a-f]{8}$/);
  });

  it('stops at 40 topics', () => {
    const many = Array.from({ length: 50 }, (_, i) => `Skill ${i}`);
    expect(assessmentTopics(skills(many))).toHaveLength(40);
  });

  it('yields nothing without a profile', () => {
    expect(assessmentTopics(null)).toEqual([]);
  });
});

describe('applyAttempt', () => {
  it('keeps the best score and counts each attempt once', () => {
    const first = applyAttempt(null, attempt('a1', score(75)));
    const lower = applyAttempt(first, attempt('a2', score(50)));
    expect(lower.best.percent).toBe(75);
    expect(lower.latest.percent).toBe(50);
    expect(lower.attempts).toBe(2);
    expect(applyAttempt(lower, attempt('a2', score(50)))).toBe(lower);
  });

  it('keeps a published topic published', () => {
    const first = {
      ...applyAttempt(null, attempt('a1', score(60))),
      public: true,
    };
    expect(applyAttempt(first, attempt('a2', score(90))).public).toBe(true);
  });
});

describe('listAssessmentTopics', () => {
  it('keeps a result whose skill left the profile', () => {
    const result = applyAttempt(null, attempt('a1', score(75)));
    const listed = listAssessmentTopics(
      assessmentTopics(skills(['TypeScript'])),
      [result],
    );
    expect(listed.map((t) => [t.topic, t.in_profile])).toEqual([
      ['TypeScript', true],
      ['Kubernetes', false],
    ]);
  });
});

describe('scores', () => {
  it('bands a percentage into a verdict', () => {
    expect([85, 84, 70, 69, 50, 49].map(verdictBand)).toEqual([
      'excellent',
      'strong',
      'strong',
      'good',
      'good',
      'practice',
    ]);
  });

  it('scores each level', () => {
    const by = scoreByLevel(
      [
        { i: 0, level: 1 },
        { i: 1, level: 2 },
        { i: 2, level: 3 },
        { i: 3, level: 3 },
      ],
      [
        { i: 0, correct: true },
        { i: 1, correct: false },
        { i: 2, correct: true },
        { i: 3, correct: false },
      ],
    );
    expect(by).toEqual({
      easy: { score: 1, total: 1 },
      medium: { score: 0, total: 1 },
      hard: { score: 1, total: 2 },
    });
  });

  it('publishes only chosen topics, best first, with nothing about the account', () => {
    const make = (topic: string, percent: number, isPublic: boolean) =>
      ({
        ...applyAttempt(null, { ...attempt('a', score(percent)), topic }),
        topic_key: topicKey(topic),
        public: isPublic,
      }) satisfies AssessmentResult;
    const published = toPublishedScores([
      make('Kubernetes', 75, true),
      make('TypeScript', 90, true),
      make('Go', 99, false),
    ]);
    expect(published).toEqual([
      { topic: 'TypeScript', percent: 90, taken_at: '2027-03-01T00:00:00Z' },
      { topic: 'Kubernetes', percent: 75, taken_at: '2027-03-01T00:00:00Z' },
    ]);
  });
});
