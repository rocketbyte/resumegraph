import { describe, expect, it } from 'vitest';
import {
  letterBodyText,
  letterFromBodyText,
  letterPrintedDate,
  type CoverLetter,
} from './cover-letter.js';

const letter: CoverLetter = {
  recipient: 'Acme Corp',
  greeting: 'Dear Hiring Team,',
  paragraphs: ['First.', 'Second.'],
  closing: 'Sincerely,',
  signature: 'Ada Lovelace',
  still_missing: [],
};

/**
 * The round trip a candidate's edit makes: the letter becomes one block of
 * prose, they rewrite it, and it becomes a letter again. What is defended
 * here is that nothing is lost on the way — a letter with no paragraphs, or
 * with the recipient dropped, is not a letter.
 */
describe('editing a cover letter as prose', () => {
  it('survives a round trip unchanged', () => {
    expect(letterFromBodyText(letterBodyText(letter), letter)).toEqual(letter);
  });

  it('reads the first block as the greeting and the last as the sign-off', () => {
    const edited = letterFromBodyText(
      'Dear Acme,\n\nOne.\n\nTwo.\n\nThree.\n\nBest regards,',
      letter,
    );
    expect(edited.greeting).toBe('Dear Acme,');
    expect(edited.paragraphs).toEqual(['One.', 'Two.', 'Three.']);
    expect(edited.closing).toBe('Best regards,');
    // Not in the block, so not the candidate's to lose.
    expect(edited.recipient).toBe('Acme Corp');
    expect(edited.signature).toBe('Ada Lovelace');
  });

  it.each([
    ['empty', ''],
    ['blank lines alone', '\n \n\n'],
  ])('keeps the letter it had when the body is %s', (_case, text) => {
    expect(letterFromBodyText(text, letter)).toEqual(letter);
  });

  it('keeps the body when only a greeting is left, and never stores none', () => {
    const edited = letterFromBodyText('Dear Acme,', letter);
    expect(edited.greeting).toBe('Dear Acme,');
    expect(edited.paragraphs).toEqual(letter.paragraphs);
    expect(edited.closing).toBe('Sincerely,');
  });

  it('is the day it was written until a date is set', () => {
    expect(letterPrintedDate({ created_at: '2026-01-02' })).toBe('2026-01-02');
    expect(
      letterPrintedDate({ created_at: '2026-01-02', date: '2026-03-04' }),
    ).toBe('2026-03-04');
  });
});
