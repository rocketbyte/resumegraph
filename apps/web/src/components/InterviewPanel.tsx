import { useState } from 'react';
import type { Question } from '@cvgs/core';
import { Badge, Button, Textarea } from '../ui/index.js';

export interface InterviewPanelProps {
  question: Question;
  index: number;
  total: number;
  onAnswer(text: string): void;
}

/** Right panel during the interview: one question at a time, in the user's words. */
export function InterviewPanel({
  question,
  index,
  total,
  onAnswer,
}: InterviewPanelProps) {
  const [text, setText] = useState('');
  const last = index + 1 >= total;

  function next() {
    onAnswer(text.trim());
    setText('');
  }

  return (
    <section className="stack" aria-label="Interview">
      <Badge tone="accent">
        Question {index + 1} of {total}
      </Badge>
      <p className="requirement">
        <strong>{question.requirement}</strong>
      </p>
      <p className="question">{question.question}</p>
      <Textarea
        aria-label="Your answer"
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Answer in your own words — how you actually did this…"
      />
      <Button disabled={text.trim().length === 0} onClick={next}>
        {last ? 'Generate resume' : 'Next question'}
      </Button>
    </section>
  );
}
