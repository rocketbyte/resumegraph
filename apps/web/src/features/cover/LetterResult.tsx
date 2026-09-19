import { useState } from 'react';
import type { CoverLetterView } from '@cvgs/core';
import { Badge, Button, Icon } from '../../ui/index.js';
import { coverLetterToText } from './coverLetterText.js';
import { LetterSheet } from './LetterSheet.js';

/** A written letter: its page, and what it could not claim. */
export function LetterResult({ letter }: { letter: CoverLetterView }) {
  return (
    <div className="letter-result">
      <LetterSheet letter={letter.letter} date={letter.created_at} />
      {letter.letter.still_missing.length > 0 && (
        <div className="letter-result__missing">
          <p className="letter-result__missing-title">
            Left out — nothing on record shows:
          </p>
          <div className="letter-result__missing-tags">
            {letter.letter.still_missing.map((m, i) => (
              <Badge key={i} tone="warning">
                {m}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Copies the letter as plain text, and says so for a moment. */
export function CopyLetterButton({ letter }: { letter: CoverLetterView }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard?.writeText(coverLetterToText(letter.letter));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Clipboard refused (permissions, insecure context): nothing copied,
         and the button simply does not claim otherwise. */
    }
  }
  return (
    <Button variant="secondary" onClick={() => void copy()}>
      <Icon name={copied ? 'check' : 'copy'} size={16} />
      {copied ? 'Copied' : 'Copy as text'}
    </Button>
  );
}
