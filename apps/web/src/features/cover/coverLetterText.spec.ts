import { describe, expect, it } from 'vitest';
import type { CoverLetter } from '@cvgs/core';
import { coverLetterToText } from './coverLetterText';

const letter: CoverLetter = {
  recipient: 'Hiring Team',
  greeting: 'Dear Hiring Team,',
  paragraphs: ['First para.', 'Second para.'],
  closing: 'Sincerely,',
  signature: 'Ada Lovelace',
  still_missing: [],
};

describe('coverLetterToText', () => {
  it('renders recipient, greeting, paragraphs, closing, and signature in order', () => {
    const text = coverLetterToText(letter);
    expect(text.indexOf('Hiring Team')).toBeLessThan(
      text.indexOf('Dear Hiring Team,'),
    );
    expect(text).toContain('First para.');
    expect(text).toContain('Second para.');
    expect(text.indexOf('Sincerely,')).toBeLessThan(
      text.indexOf('Ada Lovelace'),
    );
    expect(text).not.toMatch(/[<>]/);
  });
});
