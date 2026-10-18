import type { CoverLetter } from '@resumegraph/core';

/** Serialize a cover letter to plain text for copying. */
export function coverLetterToText(letter: CoverLetter): string {
  const lines: string[] = [];
  if (letter.recipient) lines.push(letter.recipient, '');
  lines.push(letter.greeting, '');
  for (const p of letter.paragraphs) lines.push(p, '');
  lines.push(letter.closing, letter.signature);
  return lines.join('\n');
}
