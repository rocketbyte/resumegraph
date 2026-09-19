import { useState } from 'react';
import {
  letterBodyText,
  letterFromBodyText,
  letterPrintedDate,
  type CoverLetterEdit,
  type CoverLetterView,
} from '@cvgs/core';
import { Field, Input, Textarea } from '../../ui/index.js';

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
    <div className="letter-edit">
      <div className="letter-edit__row">
        <Field label="Your name">
          {({ id }) => (
            <Input
              id={id}
              value={signature}
              onChange={(e) => {
                setSignature(e.target.value);
                publish({ signature: e.target.value });
              }}
            />
          )}
        </Field>
        <Field label="Date">
          {({ id }) => (
            <Input
              id={id}
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                publish({ date: e.target.value });
              }}
            />
          )}
        </Field>
      </div>

      <Field
        label="Letter"
        hint="Leave a blank line between paragraphs. The first is the greeting, the last is the sign-off."
      >
        {({ id, describedBy }) => (
          <Textarea
            id={id}
            aria-describedby={describedBy}
            className="letter-edit__body"
            value={body}
            rows={18}
            onChange={(e) => {
              setBody(e.target.value);
              publish({ body: e.target.value });
            }}
          />
        )}
      </Field>
    </div>
  );
}
