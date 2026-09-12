/**
 * Turning a pasted job posting into something readable, with the run's own
 * findings marked on it. Framework-free and pure: the client renders the
 * structure this produces rather than parsing text itself, which is what makes
 * every rule below testable without a DOM.
 *
 * Nothing here reads personal data. The inputs are the posting (which describes
 * an employer's vacancy) and the analyst's requirements; there is no resume text
 * and no interview answer within reach.
 */

/**
 * The least this module needs to know about a requirement to mark it.
 *
 * Structural rather than an import of either the domain outcome or the wire
 * type, so this module depends on NEITHER — it is given ids, the strings to
 * look for, and whether the résumé evidences them. `RequirementOutcomeView`
 * satisfies it as it stands.
 */
export interface MarkableRequirement {
  requirement_id: string;
  keywords: readonly string[];
  /** Whether the tailored résumé evidences this requirement. */
  covered: boolean;
}

/** How a marked run of text relates to the requirement that claimed it. */
export type MarkStatus = 'evidenced' | 'gap';

/** One run of posting text, marked when a requirement's keyword claimed it. */
export interface PostingSpan {
  text: string;
  /**
   * Absent for ordinary text. Present when this run is an occurrence of one or
   * more requirements' recorded keywords.
   */
  mark?: {
    /** Every requirement owning the keyword that matched here. */
    requirement_ids: string[];
    status: MarkStatus;
  };
}

/** A paragraph, or one item of a list, as a sequence of marked spans. */
export interface PostingBlock {
  kind: 'paragraph' | 'heading' | 'item';
  spans: PostingSpan[];
}

/**
 * Bullet markers a job posting is actually written with.
 *
 * Includes the typographic dashes and middots that survive a copy-paste out of a
 * job board, and numbered items. A marker must be followed by whitespace, so a
 * line beginning `-5% churn` stays prose rather than becoming a bullet with the
 * minus sign eaten.
 */
const BULLET = /^\s*(?:[-*•·–—]|\d{1,2}[.)])\s+/;

/**
 * The longest a line ending in `:` may be and still be read as a label.
 *
 * Generous, because these are written by whoever posted the job — "What you'll
 * be doing day to day at Acme:" is a heading — and cheap to be wrong about: the
 * penalty for a false positive is one line set as a heading, while the penalty
 * for missing one is `Requirements:` run into the front of the paragraph below.
 */
const MAX_HEADING = 90;

function isHeading(line: string): boolean {
  const t = line.trim();
  return t.endsWith(':') && t.length <= MAX_HEADING;
}

/**
 * The posting split into the blocks it was written as.
 *
 * Blank lines separate blocks. WITHIN a block, lines are re-flowed into one
 * paragraph rather than preserved as typed — postings arrive hard-wrapped from
 * job boards, and rendering those breaks verbatim gives a ragged column with a
 * different measure from every other paragraph on screen. Blank lines are the
 * author's own paragraph breaks and are the only ones honoured.
 *
 * Two exceptions to the re-flow, both for structure the author meant:
 *
 * - a line starting with a bullet marker is its own item, so a list written
 *   without a blank line above it does not get folded into the sentence before;
 * - a short line ending in `:` is its own heading, which is what keeps
 *   `Requirements:` off the front of the paragraph beneath it.
 *
 * A heading written WITHOUT a colon and with no blank line after it merges into
 * the paragraph below. That is accepted deliberately: the alternative is
 * guessing at title case or line length, and every such guess mangles ordinary
 * prose. A prose line does not end in a colon, so this rule cannot.
 */
export function postingLines(
  text: string,
): { kind: PostingBlock['kind']; text: string }[] {
  const out: { kind: PostingBlock['kind']; text: string }[] = [];
  let paragraph: string[] = [];

  const flush = () => {
    if (paragraph.length === 0) return;
    out.push({ kind: 'paragraph', text: paragraph.join(' ') });
    paragraph = [];
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    if (BULLET.test(raw)) {
      flush();
      const item = line.replace(BULLET, '').trim();
      if (item) out.push({ kind: 'item', text: item });
      continue;
    }
    if (isHeading(line)) {
      flush();
      out.push({ kind: 'heading', text: line });
      continue;
    }
    paragraph.push(line);
  }
  flush();
  return out;
}

/** A letter or a digit, in any script — what may NOT abut a keyword match. */
function isWordish(ch: string | undefined): boolean {
  return ch !== undefined && /[\p{L}\p{N}]/u.test(ch);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface Needle {
  keyword: string;
  requirement_ids: string[];
  status: MarkStatus;
}

/**
 * Every keyword worth looking for, LONGEST FIRST, de-duplicated case-insensitively.
 *
 * Length order is what makes the alternation below pick `React Native` over
 * `React` at the same position: a JavaScript alternation matches the first
 * branch that succeeds, so the ordering IS the precedence rule.
 *
 * A keyword owned by two requirements produces ONE needle owning both. Its
 * status is a gap when ANY owner is a gap — a deliberate bias: the mark is a
 * reading aid, and the requirement the candidate can still do something about
 * is the one worth their attention.
 */
function needlesOf(outcomes: readonly MarkableRequirement[]): Needle[] {
  const byKey = new Map<string, Needle>();
  for (const outcome of outcomes) {
    for (const raw of outcome.keywords) {
      const keyword = raw.trim();
      if (!keyword) continue;
      const key = keyword.toLowerCase();
      const existing = byKey.get(key);
      if (existing) {
        if (!existing.requirement_ids.includes(outcome.requirement_id)) {
          existing.requirement_ids.push(outcome.requirement_id);
        }
        if (!outcome.covered) existing.status = 'gap';
        continue;
      }
      byKey.set(key, {
        keyword,
        requirement_ids: [outcome.requirement_id],
        status: outcome.covered ? 'evidenced' : 'gap',
      });
    }
  }
  return [...byKey.values()].sort(
    (a, b) => b.keyword.length - a.keyword.length,
  );
}

/**
 * One line of posting text, split into plain and marked runs.
 *
 * Matching is case-insensitive and **boundary-checked by inspecting the
 * characters either side** rather than with `\b`. That is not fussiness: `\b`
 * is defined against `[A-Za-z0-9_]`, so it puts a boundary in the middle of
 * `C++`, `.NET`, `Node.js` and `CI/CD` — precisely the keywords an ATS posting
 * is full of. A match is kept only when neither neighbour is a letter or a
 * digit, which is what stops `Go` matching inside `Google` while still matching
 * `Go,` and `(Go)`.
 *
 * Overlaps are resolved earliest-first: once a run is taken, scanning resumes
 * after it. Combined with the longest-first alternation, `React Native
 * developer` yields one mark, not two.
 *
 * NOTHING COUNTS THESE. A keyword the analyst spelled differently from the
 * posting loses a highlight and changes no figure anywhere — which is the only
 * reason keyword matching is admissible here at all. The honest denominator is
 * requirements, and `requirementCoverage` owns it.
 */
export function markLine(
  line: string,
  needles: readonly Needle[],
): PostingSpan[] {
  if (needles.length === 0 || !line) return line ? [{ text: line }] : [];

  const pattern = new RegExp(
    needles.map((n) => escapeRegExp(n.keyword)).join('|'),
    'giu',
  );

  const spans: PostingSpan[] = [];
  let plainFrom = 0;
  let cursor = 0;

  while (cursor <= line.length) {
    pattern.lastIndex = cursor;
    const hit = pattern.exec(line);
    if (!hit) break;

    const start = hit.index;
    const end = start + hit[0].length;
    if (isWordish(line[start - 1]) || isWordish(line[end])) {
      // Inside a longer word. Step one character on, so a keyword occurring
      // later in the same word's neighbourhood is still found.
      cursor = start + 1;
      continue;
    }

    const needle = needles.find(
      (n) => n.keyword.toLowerCase() === hit[0].toLowerCase(),
    );
    if (!needle) {
      cursor = end;
      continue;
    }

    if (start > plainFrom) spans.push({ text: line.slice(plainFrom, start) });
    spans.push({
      text: line.slice(start, end),
      mark: {
        requirement_ids: [...needle.requirement_ids],
        status: needle.status,
      },
    });
    plainFrom = end;
    cursor = end;
  }

  if (plainFrom < line.length) spans.push({ text: line.slice(plainFrom) });
  return spans;
}

/**
 * The posting, ready to render: its own blocks, each split into marked spans.
 *
 * The whole point of returning this rather than a string of markup is that the
 * client never builds HTML from posting text — the candidate's pasted content
 * reaches the DOM only as React text nodes.
 */
export function annotatePosting(
  text: string,
  outcomes: readonly MarkableRequirement[],
): PostingBlock[] {
  const needles = needlesOf(outcomes);
  return postingLines(text).map((block) => ({
    kind: block.kind,
    spans: markLine(block.text, needles),
  }));
}
