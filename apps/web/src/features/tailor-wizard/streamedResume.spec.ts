import { describe, expect, it } from 'vitest';
import {
  EMPTY_STREAMED,
  firstParts,
  partsOf,
  streamedResume,
} from './streamedResume.js';

/** The writer's output as it streams: the TailoredResume JSON, in order. */
const full = JSON.stringify({
  resume_object: {
    name: 'Ada Lovelace',
    summary: 'Site reliability engineer who keeps payments up.',
    experience: [
      {
        company: 'Acme',
        title: 'SRE',
        start: '2020-01',
        end: 'Present',
        bullets: ['Ran production Kubernetes', 'Cut paging by 40%'],
      },
      { company: 'Initech', title: 'Ops engineer', bullets: [] },
    ],
    skills: [{ category: 'Infrastructure', items: ['Kubernetes', 'Go'] }],
    education: [{ degree: 'BSc CS', school: 'UCL' }],
  },
  changes: [],
  still_missing: [],
});

/** The stream cut just before `marker` — what the screen has at that moment. */
const upTo = (marker: string) => full.slice(0, full.indexOf(marker));

describe('the résumé as it streams', () => {
  it('shows only the parts already complete, never a half-written word', () => {
    const r = streamedResume(upTo('by 40%'));
    expect(r.summary).toBe('Site reliability engineer who keeps payments up.');
    expect(r.experience).toHaveLength(1);
    expect(r.experience[0]?.bullets).toEqual(['Ran production Kubernetes']);
    expect(JSON.stringify(r)).not.toContain('Cut paging');
    expect(r.skills).toEqual([]);
  });

  it('waits for a role until both its title and company are complete', () => {
    expect(streamedResume(upTo('Ops engin')).experience).toHaveLength(1);
    expect(streamedResume(upTo('"bullets":[]}')).experience).toHaveLength(2);
  });

  it('reads the whole résumé once the stream is complete', () => {
    const r = streamedResume(full);
    expect(r.experience.map((e) => e.company)).toEqual(['Acme', 'Initech']);
    expect(r.skills[0]?.items).toEqual(['Kubernetes', 'Go']);
    expect(r.education).toEqual([{ degree: 'BSc CS', school: 'UCL' }]);
  });

  it('keeps what it had when the text cannot be read yet', () => {
    const before = streamedResume(upTo('"skills"'));
    expect(streamedResume('', before)).toBe(before);
    expect(streamedResume('{"resume_obj', before)).toBe(before);
    expect(streamedResume('')).toBe(EMPTY_STREAMED);
  });
});

describe('the finished résumé, assembled in view', () => {
  const whole = streamedResume(full);

  it('reveals parts in reading order, a role before its bullets', () => {
    const three = firstParts(whole, 3);
    expect(three.summary).toBeTruthy();
    expect(three.experience).toHaveLength(1);
    expect(three.experience[0]?.bullets).toEqual(['Ran production Kubernetes']);
    expect(three.skills).toEqual([]);
  });

  it('is the whole résumé once every part is revealed', () => {
    expect(firstParts(whole, partsOf(whole))).toEqual(whole);
  });
});
