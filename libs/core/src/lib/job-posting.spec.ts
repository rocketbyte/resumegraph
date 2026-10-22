import { describe, expect, it } from 'vitest';
import {
  annotatePosting,
  markLine,
  postingLines,
  type MarkableRequirement,
  type PostingSpan,
} from './job-posting.js';

function req(
  requirement_id: string,
  keywords: string[],
  covered = true,
): MarkableRequirement {
  return { requirement_id, keywords, covered };
}

/** The marked runs only, as `text:status` — what a reader would see highlighted. */
function marks(spans: PostingSpan[]): string[] {
  return spans.filter((s) => s.mark).map((s) => `${s.text}:${s.mark?.status}`);
}

/** Every span concatenated. The posting must survive annotation unchanged. */
function joined(spans: PostingSpan[]): string {
  return spans.map((s) => s.text).join('');
}

describe('the posting as blocks', () => {
  it('re-flows a hard-wrapped paragraph instead of keeping the source breaks', () => {
    /*
     * The reason this function exists. Postings arrive wrapped at whatever
     * width the job board used, and honouring those breaks renders a column
     * with a different measure from everything else on screen.
     */
    const blocks = postingLines(
      'We are looking for an engineer\nto join a small team\nshipping payments.',
    );
    expect(blocks).toEqual([
      {
        kind: 'paragraph',
        text: 'We are looking for an engineer to join a small team shipping payments.',
      },
    ]);
  });

  it('breaks paragraphs on blank lines, which are the author’s own', () => {
    const blocks = postingLines('First thing.\n\nSecond thing.');
    expect(blocks.map((b) => b.text)).toEqual([
      'First thing.',
      'Second thing.',
    ]);
    expect(blocks.every((b) => b.kind === 'paragraph')).toBe(true);
  });

  it('keeps a label off the front of the paragraph beneath it', () => {
    /*
     * `Requirements:` with no blank line after it is how most postings are
     * written, and re-flowing alone would produce
     * "Requirements: You have five years...".
     */
    const blocks = postingLines('Requirements:\nYou have five years of Go.');
    expect(blocks).toEqual([
      { kind: 'heading', text: 'Requirements:' },
      { kind: 'paragraph', text: 'You have five years of Go.' },
    ]);
  });

  it('recognizes a section label that carries no colon', () => {
    /*
     * A real posting read `... leveraging Google Cloud services` /
     * `Core Requirements` / `Design, develop, and maintain ...` with no blank
     * lines and no colons. The colon-only rule re-flowed all of it into one
     * paragraph ending "...Google Cloud services Core Requirements".
     */
    const blocks = postingLines(
      'You will build cloud-native solutions\nCore Requirements\nWe expect five years of it.',
    );
    expect(blocks).toEqual([
      { kind: 'paragraph', text: 'You will build cloud-native solutions' },
      { kind: 'heading', text: 'Core Requirements' },
      { kind: 'paragraph', text: 'We expect five years of it.' },
    ]);
  });

  it('reads a title-cased line with lowercase stopwords as a heading', () => {
    const blocks = postingLines(
      'Apply for the Senior Backend Engineer\nWe are looking for someone great.',
    );
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'paragraph']);
  });

  it('does not promote a hard-wrapped prose line', () => {
    /*
     * `are` and `looking` are lowercase and are not stopwords, so this is a
     * sentence that happens to break after a capitalized word.
     */
    const blocks = postingLines(
      'We are looking for a Senior Backend Engineer\nto help build the platform.',
    );
    expect(blocks).toEqual([
      {
        kind: 'paragraph',
        text: 'We are looking for a Senior Backend Engineer to help build the platform.',
      },
    ]);
  });

  it('does not promote a tech-stack line, which is title case by accident', () => {
    // The comma is what tells the two apart — a heading rarely carries one.
    const blocks = postingLines(
      'TypeScript, Node.js, and Express\nare required.',
    );
    expect(blocks.map((b) => b.kind)).toEqual(['paragraph']);
  });

  it('does not promote a long line, however capitalized', () => {
    const blocks = postingLines(
      'Design And Build And Maintain And Operate And Scale Our Entire Platform\nis the job.',
    );
    expect(blocks.map((b) => b.kind)).toEqual(['paragraph']);
  });

  it('reads an all-caps label as a heading', () => {
    expect(postingLines('REQUIREMENTS\nFive years.')[0]).toEqual({
      kind: 'heading',
      text: 'REQUIREMENTS',
    });
  });

  it('judges a parenthesized word on the word, not the bracket', () => {
    expect(
      postingLines('Key Responsibilities (Remote)\nYou will ship.')[0].kind,
    ).toBe('heading');
  });

  it('reads every bullet marker a pasted posting actually uses', () => {
    const blocks = postingLines(
      '- Dash item\n* Star item\n• Bullet item\n– En dash item\n1. Numbered item\n2) Paren item',
    );
    expect(blocks.map((b) => b.kind)).toEqual(Array(6).fill('item'));
    expect(blocks.map((b) => b.text)).toEqual([
      'Dash item',
      'Star item',
      'Bullet item',
      'En dash item',
      'Numbered item',
      'Paren item',
    ]);
  });

  it('starts a list without needing a blank line above it', () => {
    const blocks = postingLines('You will:\n- Ship things\n- Fix things');
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'item', 'item']);
  });

  it('leaves a negative number alone rather than eating it as a bullet', () => {
    /*
     * `-5% churn` starts with a dash and is not a list item. The marker must be
     * followed by whitespace, which is what tells the two apart.
     */
    const blocks = postingLines('-5% churn in the first year.');
    expect(blocks).toEqual([
      { kind: 'paragraph', text: '-5% churn in the first year.' },
    ]);
  });

  it('ignores a long line ending in a colon rather than calling it a heading', () => {
    const long = `${'word '.repeat(30).trim()}:`;
    expect(postingLines(long)[0].kind).toBe('paragraph');
  });

  it('yields nothing for an empty posting', () => {
    expect(postingLines('')).toEqual([]);
    expect(postingLines('\n\n  \n')).toEqual([]);
  });
});

describe('marking the analyst’s keywords in the text', () => {
  it('marks an occurrence with its requirement’s outcome', () => {
    const spans = markLineWith('We run Kubernetes in production.', [
      req('k8s', ['Kubernetes'], true),
    ]);
    expect(marks(spans)).toEqual(['Kubernetes:evidenced']);
  });

  it('marks a requirement the resume does not evidence as a gap', () => {
    const spans = markLineWith('Terraform experience required.', [
      req('tf', ['Terraform'], false),
    ]);
    expect(marks(spans)).toEqual(['Terraform:gap']);
  });

  it('does not match Go inside Google', () => {
    /*
     * The reason nothing counts these marks, and the reason the boundary check
     * exists at all. `SavedResume` already refuses to print a keyword figure
     * for exactly this case.
     */
    const spans = markLineWith('Previously at Google.', [req('go', ['Go'])]);
    expect(marks(spans)).toEqual([]);
  });

  it('still matches Go when punctuation abuts it', () => {
    expect(
      marks(markLineWith('Go, Rust (Go) and Go.', [req('go', ['Go'])])),
    ).toEqual(['Go:evidenced', 'Go:evidenced', 'Go:evidenced']);
  });

  it('matches the keywords a word-boundary regex gets wrong', () => {
    /*
     * `\b` is defined against [A-Za-z0-9_], so it puts a boundary inside every
     * one of these — which is why the boundary is checked by hand.
     */
    const line = 'You know C++, .NET, Node.js and CI/CD.';
    const spans = markLineWith(line, [
      req('cpp', ['C++']),
      req('net', ['.NET']),
      req('node', ['Node.js']),
      req('cicd', ['CI/CD']),
    ]);
    expect(marks(spans)).toEqual([
      'C++:evidenced',
      '.NET:evidenced',
      'Node.js:evidenced',
      'CI/CD:evidenced',
    ]);
  });

  it('prefers the longer keyword at the same position', () => {
    const spans = markLineWith('React Native developers wanted.', [
      req('react', ['React']),
      req('rn', ['React Native']),
    ]);
    expect(marks(spans)).toEqual(['React Native:evidenced']);
  });

  it('is case-insensitive but keeps the posting’s own spelling', () => {
    const spans = markLineWith('We use kubernetes daily.', [
      req('k8s', ['Kubernetes']),
    ]);
    expect(marks(spans)).toEqual(['kubernetes:evidenced']);
  });

  it('gives a shared keyword every owner, and the gap’s status', () => {
    /*
     * A deliberate bias: the mark is a reading aid, and the requirement the
     * candidate can still act on is the one worth their attention.
     */
    const spans = markLineWith('Strong AWS background.', [
      req('infra', ['AWS'], true),
      req('cost', ['AWS'], false),
    ]);
    expect(spans.find((s) => s.mark)?.mark).toEqual({
      requirement_ids: ['infra', 'cost'],
      status: 'gap',
    });
  });

  it('leaves no trace of a requirement whose keywords are absent', () => {
    const spans = markLineWith('A posting about nothing in particular.', [
      req('tf', ['Terraform'], false),
    ]);
    expect(marks(spans)).toEqual([]);
    expect(spans).toHaveLength(1);
  });

  it('never alters the text it marks', () => {
    const line = 'Go and Kubernetes and Google and go-lang.';
    const spans = markLineWith(line, [
      req('go', ['Go']),
      req('k8s', ['Kubernetes']),
    ]);
    expect(joined(spans)).toBe(line);
  });

  it('returns the line untouched when there are no keywords at all', () => {
    expect(markLine('Anything.', [])).toEqual([{ text: 'Anything.' }]);
  });
});

describe('annotating a whole posting', () => {
  it('marks across blocks and preserves their kinds', () => {
    const blocks = annotatePosting(
      'About the role.\n\nRequirements:\n- Five years of Go\n- Terraform',
      [req('go', ['Go'], true), req('tf', ['Terraform'], false)],
    );
    expect(blocks.map((b) => b.kind)).toEqual([
      'paragraph',
      'heading',
      'item',
      'item',
    ]);
    expect(blocks.flatMap((b) => marks(b.spans))).toEqual([
      'Go:evidenced',
      'Terraform:gap',
    ]);
  });

  it('reproduces the posting verbatim once blocks are rejoined', () => {
    const text = 'We use Go.\n\n- And Terraform';
    const blocks = annotatePosting(text, [
      req('go', ['Go']),
      req('tf', ['Terraform'], false),
    ]);
    expect(blocks.map((b) => joined(b.spans))).toEqual([
      'We use Go.',
      'And Terraform',
    ]);
  });
});

function markLineWith(
  line: string,
  reqs: MarkableRequirement[],
): PostingSpan[] {
  // Through `annotatePosting`, so the needle ordering under test is the one the
  // product actually runs — `markLine` takes needles, not requirements.
  return annotatePosting(line, reqs)[0]?.spans ?? [];
}
