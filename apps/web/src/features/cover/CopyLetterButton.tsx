import { useState } from 'react';
import type { CoverLetterView } from '@resumegraph/core';
import { coverLetterToText } from './coverLetterText.js';
import { m } from '../../i18n/index.js';
import { IconCheck, IconCopy } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';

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
    <Button variant="outline" onClick={() => void copy()}>
      {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
      {copied ? m.letter_copied() : m.letter_copy_text()}
    </Button>
  );
}
