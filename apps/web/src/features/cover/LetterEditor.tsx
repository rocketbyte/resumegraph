import { useState } from 'react';
import {
  letterBodyText,
  letterFromBodyText,
  letterPrintedDate,
  type CoverLetterEdit,
  type CoverLetterView,
} from '@resumegraph/core';
import { m } from '../../i18n/index.js';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

/** A date input speaks `YYYY-MM-DD`; a stored date may be a full timestamp. */
const asDateValue = (iso: string) => iso.slice(0, 10);

export interface LetterEditorProps {
  letter: CoverLetterView;
  /** Reports what was typed; the dialog saves it. */
  onChange: (edit: CoverLetterEdit) => void;
}

/**
 * The letter as a form: the name it is signed with, the date it carries, and
 * the letter itself as one block of prose.
 *
 * One block rather than a field per paragraph, because rewriting a letter
 * means merging two paragraphs and splitting another — which a fixed set of
 * fields cannot express. The first block is the greeting and the last is the
 * sign-off, which is how the letter reads on the page.
 */
export function LetterEditor({ letter, onChange }: LetterEditorProps) {
  const [signature, setSignature] = useState(letter.letter.signature);
  const [date, setDate] = useState(asDateValue(letterPrintedDate(letter)));
  const [body, setBody] = useState(letterBodyText(letter.letter));

  const publish = (next: {
    signature?: string;
    date?: string;
    body?: string;
  }) => {
    const signed = next.signature ?? signature;
    const dated = next.date ?? date;
    const written = next.body ?? body;
    onChange({
      letter: {
        ...letterFromBodyText(written, letter.letter),
        signature: signed,
      },
      ...(dated && { date: dated }),
    });
  };

  return (
    <div className="grid gap-(--space-5) px-(--space-2) pt-(--space-5) pb-(--space-2) max-[40rem]:px-0 max-[40rem]:pt-(--space-4) max-[40rem]:pb-0">
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-(--space-5) max-[40rem]:grid-cols-[minmax(0,1fr)] max-[40rem]:gap-(--space-4)">
        <Field>
          <FieldLabel>{m.letter_your_name()}</FieldLabel>
          <Input
            value={signature}
            onChange={(e) => {
              setSignature(e.target.value);
              publish({ signature: e.target.value });
            }}
          />
        </Field>
        <Field>
          <FieldLabel>{m.letter_date()}</FieldLabel>
          <Input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              publish({ date: e.target.value });
            }}
          />
        </Field>
      </div>

      <Field>
        <FieldLabel>{m.letter_body()}</FieldLabel>
        <Textarea
          className="resize-y font-serif"
          value={body}
          rows={18}
          onChange={(e) => {
            setBody(e.target.value);
            publish({ body: e.target.value });
          }}
        />
        <FieldDescription>{m.letter_body_hint()}</FieldDescription>
      </Field>
    </div>
  );
}
