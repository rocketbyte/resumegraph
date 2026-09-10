import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createBlankRunClient, type BlankRunClient } from '../api.js';
import { Card, Icon, Spinner } from '../ui/index.js';

export interface NewDocumentCardProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: BlankRunClient;
}

/**
 * The blank page at the head of the library: start a document from scratch.
 *
 * A tile rather than a button in the header, because the shape of the thing you
 * get is the clearest description of it — a page, empty, standing in the grid
 * beside the documents it would join.
 *
 * FIRST in the grid, not last. Last moves as the library grows — it is in the
 * corner of the screen with three documents and below the fold with twelve —
 * and a control whose position depends on how much you own is one you have to
 * look for. First is the same place forever.
 *
 * It is deliberately NOT offered on an empty library: that screen already has
 * an `EmptyState` whose whole job is this, with room to say what a document is
 * and what starting one costs.
 *
 * ## From scratch, and what that had to cost
 *
 * Pressing it mints a real document and opens the editor on it — an empty
 * résumé carrying the candidate's own name, taken from their career record or
 * their account, because `ResumeObjectSchema` requires one and starting from
 * scratch should not begin by asking for something already on file.
 *
 * Every other document here is a run against a posting, and this one is not, so
 * it has no job spec, no gap report and no match score. That is one absence
 * rather than four: all three are derived against a job.
 *
 * It costs no allowance. Nothing on this path calls a model — there is nothing
 * to analyze and nothing to write — so the metering gate, which stands in front
 * of billable work, would be charging a candidate for pressing New.
 *
 * ## Tailoring, underneath
 *
 * The tailoring flow is the product's other answer and the better one for a
 * specific posting, so it is named here rather than left to the sidebar. It is
 * a SECONDARY link under the tile: a candidate who knows which job they are
 * applying for should be able to say so from the same place, without the two
 * offers competing to be pressed.
 */
export function NewDocumentCard({ client }: NewDocumentCardProps) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function start() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const { run_id } = await (
        client ?? createBlankRunClient()
      ).createBlankRun();
      /* Straight into the editor: an empty document has nothing to review, and
         the review screen would be a page of headings with nothing under them. */
      navigate(`/resumes/${run_id}/editor`);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <Card interactive className="doc-card doc-card--new">
      <button
        type="button"
        className="doc-new"
        onClick={() => void start()}
        disabled={busy}
        aria-label="Start a resume from scratch"
      >
        {/*
         * The same frame the miniatures sit in, so the tile is a PAGE in a row
         * of pages rather than a panel among them — and at the same 8.5/11, so
         * it is exactly as tall as the documents beside it and the row does not
         * step.
         */}
        <span className="doc-card__preview doc-new__page">
          <span className="doc-new__mark" aria-hidden="true">
            {busy ? <Spinner /> : <Icon name="add" size={26} />}
          </span>
        </span>
        <span className="doc-new__label">
          {busy ? 'Creating…' : 'Blank resume'}
        </span>
        <span className="doc-new__lede">
          {failed
            ? 'Couldn’t start it — try again.'
            : 'Start from scratch and write it yourself.'}
        </span>
      </button>

      {/*
       * The other answer, named rather than hidden in the sidebar — and
       * secondary, so the two offers do not compete to be pressed. A candidate
       * who already knows which job they are applying for should be able to say
       * so from the place they are standing.
       */}
      <Link to="/resumes/new" className="doc-new__alt">
        Or tailor one to a job
        <Icon name="arrow_forward" size={14} />
      </Link>
    </Card>
  );
}
