import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  asResumeObject,
  DEFAULT_TEMPLATE_ID,
  planHasGrant,
  type RunView,
  type UsageView,
} from '@cvgs/core';
import {
  createAccountClient,
  createResumeClient,
  type AccountClient,
  type ResumeClient,
} from '../api.js';
import { useExportPdf } from '../features/template/useExportPdf.js';
import {
  Alert,
  Card,
  Icon,
  LoadingState,
  SidePanelCard,
  SidePanelColumn,
  cx,
} from '../ui/index.js';
import { TemplateDocument } from '@cvgs/resume-templates';
import { DownloadMenu } from '../features/template/DownloadMenu.js';
import { downloadResumeText } from '../features/template/downloadResume.js';
import { MatchScoreCard } from '../components/MatchScoreCard.js';
import { relativeTime } from '../relativeTime.js';
import './saved-resume.css';

export interface SavedResumeProps {
  /** Injectable for tests; defaults to the real fetch-backed clients. */
  client?: ResumeClient;
  accountClient?: AccountClient;
}

/**
 * One saved run: the document it produced, and the account of how it was made.
 *
 * Both halves matter. The score says the résumé improved; the changes say how,
 * in the writer's own words, and `still_missing` says what it refused to
 * fabricate. Those live in a column that does NOT scroll with the document —
 * they used to, so on the second page of a résumé the account of what was done
 * to it was simply gone.
 *
 * The coverage figure is REQUIREMENTS, not keywords. The reference design shows
 * "KEYWORDS 28 / 34" and this page cannot honestly show it: `job.keywords` is
 * capped at eight for display, so the denominator would mean "how many we show"
 * rather than "how many the posting has", and matching keyword text against the
 * résumé puts a precise number on a crude test ("Go" matching "Google") on the
 * one page whose whole subject is not overstating things. Requirements are what
 * the audit actually scored, and the count shares its rule with the score beside
 * it. See `resume-preview-redesign`.
 */
export function SavedResume({ client, accountClient }: SavedResumeProps) {
  const { id } = useParams<{ id: string }>();
  const [run, setRun] = useState<RunView | null>(null);
  const [error, setError] = useState(false);
  const [usage, setUsage] = useState<UsageView | null>(null);

  useEffect(() => {
    if (!id) return;
    const c = client ?? createResumeClient();
    let alive = true;
    c.getRun(id)
      .then((r) => alive && setRun(r))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [id, client]);

  const account = useMemo(
    () => accountClient ?? createAccountClient(),
    [accountClient],
  );
  /*
   * The export entitlement, read the same way the editor reads it. A product
   * boundary rather than a security one, and it falls CLOSED: a failed read
   * must not silently unlock a paid format.
   */
  useEffect(() => {
    let alive = true;
    account
      .getUsage()
      .then((u) => alive && setUsage(u))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [account]);
  const canExport = usage ? planHasGrant(usage.plan, 'template_export') : false;

  if (error) {
    return (
      <div className="section">
        <Alert tone="danger">Couldn’t load this resume.</Alert>
      </div>
    );
  }
  if (run === null) {
    return <LoadingState label="Loading this resume" />;
  }

  /*
   * A run that produced nothing has no document to frame, no score to explain
   * and nothing to edit. It gets the status and stops — the editor entry is
   * ABSENT rather than disabled, which `resume-library` requires.
   */
  if (!run.result) {
    return (
      <div className="section">
        <PreviewHeader
          run={run}
          id={id}
          canExport={canExport}
          client={client}
        />
        <Card>
          <p className="muted">
            This resume is <strong>{run.status}</strong> — no tailored result
            yet.
          </p>
        </Card>
      </div>
    );
  }

  const { changes, still_missing: stillMissing } = run.result;

  /*
   * How much of the POSTING this résumé now evidences — the audit's own
   * requirements, evidenced over total (`requirementCoverage`).
   *
   * NOT the keyword figure the reference design shows. `job.keywords` is capped
   * at eight for display, so `n / 8` would print a denominator meaning "how many
   * keywords we show you" while reading as "how many the posting has". Both or
   * neither: a count with no denominator is a number nobody can read.
   */
  const coverage =
    run.requirements_evidenced != null &&
    run.requirements_total != null &&
    run.requirements_total > 0;

  /*
   * A document written from scratch has no posting behind it — so no match
   * score, no requirement audit and no account of what the writer changed,
   * because there was no writer. Absent reads as `tailored`: every document was
   * one before the blank page existed.
   */
  const scratch = run.origin === 'scratch';

  return (
    <div className={cx('section', 'preview', scratch && 'preview--solo')}>
      <PreviewHeader run={run} id={id} canExport={canExport} client={client} />

      {/* A page on its own ground, the way the editor presents the same
          document — one résumé should not look like two objects. */}
      <section className="preview__stage" aria-label="Resume preview">
        <div className="preview__page">
          <TemplateDocument
            resume={asResumeObject(run.result.resume_object)}
            presentation={run.presentation}
          />
        </div>
      </section>

      {/*
       * The whole column, not just its empty cards.
       *
       * It is titled "How this resume was tailored", and for a document nobody
       * tailored that question has no answer rather than an empty one — the
       * score card drew a blank tile, and the improvements card drew nothing at
       * all. A panel that reports on work is absent when there was no work.
       */}
      {!scratch && (
        <SidePanelColumn label="How this resume was tailored">
          <SidePanelCard className="preview__score">
            {/* The same card the live review renders — #27 exists to stop this
              page keeping a second copy of it. */}
            <MatchScoreCard
              before={run.match_score ?? null}
              after={run.match_score_after ?? null}
            />

            {/*
             * Figures the run genuinely produced. Absent rather than zeroed when
             * it produced none: a run predating these fields showing "0 changes"
             * would be reporting a failure that did not happen.
             */}
            {(coverage || changes.length > 0 || stillMissing.length > 0) && (
              <div className="preview__stats">
                {coverage ? (
                  <p className="preview__stat">
                    <span className="preview__stat-label">Requirements</span>
                    <span className="preview__stat-value">
                      {run.requirements_evidenced} / {run.requirements_total}
                    </span>
                  </p>
                ) : (
                  changes.length > 0 && (
                    <p className="preview__stat">
                      <span className="preview__stat-label">Changes made</span>
                      <span className="preview__stat-value">
                        {changes.length}
                      </span>
                    </p>
                  )
                )}
                {stillMissing.length > 0 && (
                  <p className="preview__stat">
                    <span className="preview__stat-label">Gaps left</span>
                    <span className="preview__stat-value">
                      {stillMissing.length}
                    </span>
                  </p>
                )}
              </div>
            )}
          </SidePanelCard>

          {changes.length > 0 && (
            <SidePanelCard
              grow
              header={
                <h2 className="preview__card-title">
                  <Icon name="auto_fix" size={15} />
                  Key improvements
                </h2>
              }
            >
              {/*
               * The writer's own account of its work — evidence, not an audit.
               * Titled for what it is: these are the changes it made, not a
               * guarantee that each one improved the résumé.
               */}
              {changes.map((change, i) => (
                <p className="preview__change" key={i}>
                  <span className="preview__change-tick" aria-hidden="true">
                    <Icon name="check" size={11} />
                  </span>
                  <span>{change}</span>
                </p>
              ))}
              {stillMissing.length > 0 && (
                <>
                  <h3 className="preview__card-subtitle">
                    Still not evidenced
                  </h3>
                  {stillMissing.map((item, i) => (
                    <p className="preview__change preview__change--gap" key={i}>
                      <span className="preview__change-tick" aria-hidden="true">
                        <Icon name="more" size={11} />
                      </span>
                      <span>{item}</span>
                    </p>
                  ))}
                </>
              )}
            </SidePanelCard>
          )}
        </SidePanelColumn>
      )}
    </div>
  );
}

/**
 * What the résumé is, what it was tailored for, and what can be done with it.
 *
 * The role and company are on the run and were going unused — for a candidate
 * holding eleven résumés, which posting this one was built against is the most
 * useful fact about it. Omitted entirely when the run carries neither, rather
 * than rendered as an empty field.
 */
function PreviewHeader({
  run,
  id,
  canExport,
  client,
}: {
  run: RunView;
  id?: string;
  canExport: boolean;
  client?: ResumeClient;
}) {
  const resumeClient = useMemo(() => client ?? createResumeClient(), [client]);
  const { status: exportStatus, exportPdf } = useExportPdf(resumeClient);
  /*
   * Role, company, and when it last moved — each dropped rather than padded
   * when the run does not carry it, so the line never ends on a dangling
   * separator or an empty field.
   */
  /* Absent reads as `tailored`: every document was, before the blank page. */
  const scratch = run.origin === 'scratch';

  const provenance = [
    run.job?.title,
    run.job?.company,
    // Relative, because the question is "is this the current one?" and a date
    // makes the reader do the subtraction.
    run.updated_at && `updated ${relativeTime(run.updated_at)}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <header className="preview__head">
      <div className="preview__ident">
        <div className="preview__title-row">
          {/*
           * What this document IS, which is not the same for both kinds.
           *
           * A document started from a blank page was announced as "Tailored
           * resume · Generated" and neither word was true: nothing tailored it
           * and nothing generated it — the candidate wrote it. Claiming
           * otherwise on the page they are about to send an employer is the
           * product describing work it did not do.
           *
           * The badge goes with it rather than being reworded. It reports what
           * the PIPELINE did, and for this document the pipeline did nothing;
           * an unfinished status still shows, because that is a fact about a
           * run and a scratch document has no run to be unfinished.
           */}
          <h1 className="preview__title">
            {scratch ? 'Resume' : 'Tailored resume'}
          </h1>
          {!scratch && (
            <span className="preview__status" data-status={run.status}>
              {run.status === 'done' ? 'Generated' : run.status}
            </span>
          )}
        </div>
        {provenance && <p className="preview__provenance">{provenance}</p>}
      </div>

      {/*
       * A finished résumé can be exported and can be corrected and re-templated
       * without re-running the tailoring (#29). An unfinished one has neither,
       * so both controls are absent rather than disabled.
       */}
      {run.result && (
        <div className="preview__actions">
          {/*
           * The editor's own export menu, not a second one: the format list,
           * the file naming and the entitlement copy all live there, and a
           * second copy on this page is how the two start offering different
           * formats.
           */}
          <DownloadMenu
            canExport={canExport}
            exporting={exportStatus.state === 'running'}
            label="Export"
            triggerClassName="ui-btn ui-btn--md preview__export"
            onExportPdf={() => exportPdf(run)}
            onExportText={() =>
              downloadResumeText(
                run,
                run.presentation?.edits ?? [],
                run.presentation?.template_id ?? DEFAULT_TEMPLATE_ID,
              )
            }
          />
          <Link
            to={`/resumes/${id}/editor`}
            className="ui-btn ui-btn--primary ui-btn--md"
          >
            <Icon name="auto_fix" size={16} />
            Edit resume
          </Link>
        </div>
      )}
    </header>
  );
}
