import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createBlankRunClient, type BlankRunClient } from '../api.js';
import { StartResumeDialog } from './StartResumeDialog.js';
import { m } from '../i18n/index.js';
import { editorPath } from '../routes/documentRoutes.js';
import { IconArrowRight, IconPlus } from '@tabler/icons-react';
import { Card } from '@/components/Card';
import {
  NEW_ALT,
  NEW_BUTTON,
  NEW_CARD,
  NEW_LABEL,
  NEW_LEDE,
  NEW_MARK,
  NEW_PAGE,
  ROW_ALT,
  ROW_MAIN,
  ROW_NEW,
  ROW_NEW_BUTTON,
  ROW_NEW_MARK,
  ROW_SUB,
  ROW_TITLE,
} from '@/features/library/libraryStyles';

export interface NewDocumentCardProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: BlankRunClient;
  /** `row` is the list view's line, beside the documents' own rows. */
  variant?: 'card' | 'row';
}

/**
 * The one way into a new document, at the head of the library.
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
 * ## One tile, two ways in
 *
 * Pressing it asks WHICH — a blank page, or a resume the candidate already has.
 * The alternative was a second tile beside this one, and it was built that way
 * first; one entry point for "start a document" is the shape that was wanted,
 * and it keeps the head of the grid to a single offer however many ways in
 * there turn out to be.
 *
 * The tile is therefore named for the QUESTION, not for one of the answers. It
 * said "Blank resume — start from scratch and write it yourself", and a control
 * promising blank which then asks whether blank was meant is a press that
 * carries no information and contradicts its own label. Naming it for the
 * choice is what makes asking one honest.
 *
 * ## What each way costs
 *
 * A blank page mints a real document and opens the editor on it — an empty
 * resume carrying the candidate's own name, taken from their career record or
 * their account, because `ResumeObjectSchema` requires one and starting from
 * scratch should not begin by asking for something already on file. It costs no
 * allowance: nothing on that path calls a model, so the metering gate would be
 * charging a candidate for pressing New.
 *
 * An import DOES call one, and says so in the dialog before a file is chosen.
 *
 * Neither is a run against a posting, so neither has a job spec, a gap report or
 * a match score. That is one absence rather than four: all three are derived
 * against a job.
 *
 * ## Tailoring, underneath
 *
 * The tailoring flow is the product's other answer and the better one for a
 * specific posting, so it is named here rather than left to the sidebar. It is
 * a SECONDARY link under the tile: a candidate who knows which job they are
 * applying for should be able to say so from the same place, without the two
 * offers competing to be pressed.
 */

export function NewDocumentCard({
  client,
  variant = 'card',
}: NewDocumentCardProps) {
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const runClient = useMemo(() => client ?? createBlankRunClient(), [client]);

  /*
   * Mounted only while open, so each visit starts with no file chosen and no
   * error left over from the last attempt. Straight into the editor either
   * way: a new document has nothing to review, and an imported one's editor IS
   * its review.
   */
  const dialog = asking && (
    <StartResumeDialog
      open
      client={runClient}
      onClose={() => setAsking(false)}
      onCreated={(runId) => navigate(editorPath(runId))}
    />
  );

  if (variant === 'row') {
    return (
      <div className={ROW_NEW}>
        <button
          type="button"
          className={ROW_NEW_BUTTON}
          onClick={() => setAsking(true)}
          aria-label={m.start_title()}
        >
          <span className={ROW_NEW_MARK} aria-hidden="true">
            <IconPlus size={18} />
          </span>
          <span className={ROW_MAIN}>
            <span className={ROW_TITLE}>{m.new_resume()}</span>
            <span className={ROW_SUB}>{m.new_resume_lede()}</span>
          </span>
        </button>
        <Link to="/resumes/new" className={ROW_ALT}>
          {m.new_resume_or_tailor()}
          <IconArrowRight size={14} />
        </Link>
        {dialog}
      </div>
    );
  }

  return (
    <Card interactive className={NEW_CARD}>
      <button
        type="button"
        className={NEW_BUTTON}
        onClick={() => setAsking(true)}
        aria-label={m.start_title()}
      >
        {/*
         * The same frame the miniatures sit in, so the tile is a PAGE in a row
         * of pages rather than a panel among them — and at the same 8.5/11, so
         * it is exactly as tall as the documents beside it and the row does not
         * step.
         */}
        <span className={NEW_PAGE}>
          <span className={NEW_MARK} aria-hidden="true">
            <IconPlus size={26} />
          </span>
        </span>
        <span className={NEW_LABEL}>{m.new_resume()}</span>
        <span className={NEW_LEDE}>{m.new_resume_lede()}</span>
      </button>

      {/*
       * The other answer, named rather than hidden in the sidebar — and
       * secondary, so the two offers do not compete to be pressed. A candidate
       * who already knows which job they are applying for should be able to say
       * so from the place they are standing.
       */}
      <Link to="/resumes/new" className={NEW_ALT}>
        {m.new_resume_or_tailor()}
        <IconArrowRight size={14} />
      </Link>

      {dialog}
    </Card>
  );
}
