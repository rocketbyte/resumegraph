import { useState } from 'react';
import type { CoverLetter } from '@cvgs/core';
import { Badge, Button, Card } from '../../ui/index.js';
import { coverLetterToText } from './coverLetterText.js';

export interface LetterViewProps {
  letter: CoverLetter;
}

/** Renders a structured cover letter with its grounding audit and a copy action. */
export function LetterView({ letter }: LetterViewProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard?.writeText(coverLetterToText(letter));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable — ignore */
    }
  }

  return (
    <Card className="letter">
      <div className="letter__bar">
        <Button variant="secondary" size="sm" onClick={() => void copy()}>
          {copied ? 'Copied!' : 'Copy as text'}
        </Button>
      </div>

      <div className="letter__body">
        {letter.recipient && <p>{letter.recipient}</p>}
        <p>{letter.greeting}</p>
        {letter.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <p>{letter.closing}</p>
        <p>{letter.signature}</p>
      </div>

      {letter.still_missing.length > 0 && (
        <div className="letter__missing">
          <h3>Still missing</h3>
          <div className="letter__missing-tags">
            {letter.still_missing.map((m, i) => (
              <Badge key={i} tone="warning">
                {m}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
