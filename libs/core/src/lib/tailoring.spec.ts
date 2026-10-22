import { describe, expect, it } from 'vitest';
import { blankTailoredResume } from './tailoring.js';

describe('a document started from scratch', () => {
  it('is an ordinary tailored resume, empty', () => {
    /*
     * A valid `TailoredResume` and not a special shape, so every surface that
     * already renders, edits, paginates and exports one takes it unchanged.
     */
    const blank = blankTailoredResume('Ada Lovelace');
    expect(blank.resume_object.name).toBe('Ada Lovelace');
    expect(blank.resume_object.experience).toEqual([]);
    expect(blank.resume_object.summary).toBe('');
    expect(blank.changes).toEqual([]);
    expect(blank.still_missing).toEqual([]);
  });

  it('refuses a document addressed to nobody', () => {
    // `ResumeObjectSchema` requires a name, correctly: a resume with none is
    // not a document. It comes from what the product already knows, so starting
    // from scratch never begins by asking for it again.
    expect(() => blankTailoredResume('')).toThrow();
  });
});
