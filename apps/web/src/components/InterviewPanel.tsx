import { useEffect, useRef, useState } from 'react';
import type { Question } from '@cvgs/core';
import type { AnsweredPair } from '../hooks/useRun.js';
import { Button, ChatBubble, Icon, Textarea } from '../ui/index.js';

export interface InterviewPanelProps {
  question: Question;
  /** 0-based index of the live question. */
  index: number;
  total: number;
  /** Questions already answered, oldest first — kept visible as the transcript. */
  answered: readonly AnsweredPair[];
  /** The role being interviewed for, shown in the coach header when known. */
  targetRole?: string;
  onAnswer(text: string): void;
}

/** How a question is labelled everywhere in the transcript. */
function questionLabel(index: number, total: number): string {
  return `Question ${index + 1} of ${total}`;
}

/**
 * The interview, presented as a chat (web-stitch-redesign, #19).
 *
 * The questions are the STATIC array the create-run response returned; this
 * component only presents them. Nothing here calls a model — answering does not
 * hit the network at all until the final question, which submits every answer
 * in one batch.
 */
export function InterviewPanel({
  question,
  index,
  total,
  answered,
  targetRole,
  onAnswer,
}: InterviewPanelProps) {
  const [text, setText] = useState('');
  const liveRef = useRef<HTMLDivElement>(null);
  const last = index + 1 >= total;

  // Keep the live question in view as the transcript grows past the panel.
  // `scrollIntoView` is absent in jsdom and in older embedded webviews, so it
  // is called only when present rather than assumed.
  useEffect(() => {
    liveRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [index]);

  function next() {
    onAnswer(text.trim());
    setText('');
  }

  return (
    <section className="interview" aria-label="Interview">
      <header className="interview__head">
        <span className="interview__avatar" aria-hidden="true">
          <Icon name="sparkle" size={28} />
        </span>
        <h2 className="interview__coach">Interview coach</h2>
        <p className="interview__subtitle">
          {targetRole
            ? `Filling the gaps for ${targetRole}`
            : 'Filling the gaps your resume did not prove'}
        </p>
      </header>

      <div className="interview__transcript" aria-live="polite">
        {answered.map((pair) => (
          <div key={pair.question.requirement_id} className="interview__turn">
            <ChatBubble
              author="coach"
              label={questionLabel(pair.index, total)}
              meta={pair.question.requirement}
            >
              {pair.question.question}
            </ChatBubble>
            <ChatBubble author="candidate" label="Your answer">
              {pair.answer}
            </ChatBubble>
          </div>
        ))}

        <div className="interview__turn" ref={liveRef}>
          <ChatBubble
            author="coach"
            label={questionLabel(index, total)}
            meta={question.requirement}
          >
            {question.question}
          </ChatBubble>
        </div>
      </div>

      <div className="interview__composer">
        <Textarea
          aria-label={`Your answer to ${questionLabel(index, total)}`}
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Answer in your own words — how you actually did this…"
        />
        <div className="interview__composer-actions">
          {/*
            The position is NOT repeated here — the live question's bubble sits
            directly above this composer and already carries it. Repeating it
            would make a screen reader announce the same number twice.
          */}
          <p className="interview__counter">
            {total - index - 1 > 0
              ? `${total - index - 1} more after this`
              : 'Last question'}
          </p>
          <Button disabled={text.trim().length === 0} onClick={next}>
            {last ? 'Generate resume' : 'Send answer'}
            <Icon name={last ? 'auto_fix' : 'send'} size={18} />
          </Button>
        </div>
      </div>
    </section>
  );
}
