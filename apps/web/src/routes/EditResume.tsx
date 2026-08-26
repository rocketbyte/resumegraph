import { Link, useParams } from 'react-router-dom';
import { asResumeObject, isSetEdit } from '@cvgs/core';
import type { AccountClient, ResumeClient, TemplateClient } from '../api.js';
import { Alert, Card, Icon, LoadingState, Spinner } from '../ui/index.js';
import { DocumentWorkbench } from '../features/template/DocumentWorkbench.js';
import { DownloadMenu } from '../features/template/DownloadMenu.js';
import { downloadResumeText } from '../features/template/downloadResume.js';
import {
  useDesignerState,
  usePresentedResume,
} from '../features/template/useDesignerState.js';
import '../features/template/designer.css';

export interface EditResumeProps {
  /** Injectable for tests; defaults to the real fetch-backed clients. */
  client?: ResumeClient;
  accountClient?: AccountClient;
  /** Injectable for tests; supplies the templates the rail offers. */
  templateClient?: TemplateClient;
}

/**
 * What the save control says, per state.
 *
 * The bar no longer carries a status sentence — it was a line of prose in a row
 * of controls, and it pushed the actions onto a second line. The state lives on
 * the control it describes: as its tooltip and accessible name, as whether it is
 * actionable, and as its tone. Nothing is lost for a screen reader either; the
 * live region below announces the same transitions.
 */
const SAVE_LABEL = {
  idle: 'All changes saved',
  dirty: 'Save changes',
  saving: 'Saving…',
  saved: 'All changes saved',
  error: 'Couldn’t save — try again',
} as const;

/**
 * `/resumes/:id/editor` — where a candidate edits their résumé.
 *
 * The screen leads with the DOCUMENT. Its own title block, a second "back" link
 * beside the shell's, a lone save bar and a hint line used to occupy the first
 * ~370px, so the thing the page exists to show started below four bands of
 * chrome. Save and export now sit at the end of the one action bar, where a
 * document editor puts them.
 *
 * Nothing on this route calls a model: the résumé was written once, and
 * presenting it is arithmetic over data the run already paid for.
 */
export function EditResume({
  client,
  accountClient,
  templateClient,
}: EditResumeProps) {
  const { id } = useParams<{ id: string }>();
  const {
    run,
    loadFailed,
    templateId,
    edits,
    status,
    canExport,
    style,
    formats,
    selectedFormat,
    setEdits,
    setStyle,
    setSelection,
    formatSelection,
    chooseTemplate,
    save,
  } = useDesignerState(id, client, accountClient);

  /*
   * Widened: the writer's schema omits `custom_sections`, and the editor works
   * against the full résumé the templates render.
   */
  const written = run?.result?.resume_object;
  const base = written ? asResumeObject(written) : null;
  const presented = usePresentedResume(run, edits, templateId);

  if (loadFailed) {
    return (
      <div className="section">
        <Alert tone="danger">Couldn’t load this resume.</Alert>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="section">
        <LoadingState label="Loading this resume" />
      </div>
    );
  }

  // A run that produced no tailored resume has nothing to design. Say what its
  // status is rather than offering an editor over nothing.
  if (!base || !presented) {
    return (
      <div className="section">
        <header className="section__head">
          <h1>Editor</h1>
        </header>
        <Card>
          <p className="muted">
            This resume is <strong>{run.status}</strong> — there is nothing to
            edit yet.
          </p>
          <Link to={`/resumes/${id}`}>Back to the resume</Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="section">
      <DocumentWorkbench
        actions={
          <>
            {/*
             * The state, for assistive tech. The visible cue is the control
             * itself; this is what keeps that from being a purely visual
             * signal.
             */}
            <span className="sr-only" role="status">
              {SAVE_LABEL[status]}
            </span>

            <button
              type="button"
              className="fmt__action"
              data-tone={status === 'error' ? 'error' : undefined}
              data-pending={status === 'dirty' || undefined}
              aria-label={SAVE_LABEL[status]}
              title={SAVE_LABEL[status]}
              disabled={status === 'idle' || status === 'saved'}
              onClick={() => void save()}
            >
              {status === 'saving' ? (
                <Spinner />
              ) : (
                <Icon name="save" size={16} />
              )}
            </button>

            <DownloadMenu
              canExport={canExport}
              onExportPdf={() => window.print()}
              onExportText={() => downloadResumeText(run, edits, templateId)}
            />
          </>
        }
        documentKey={run.run_id}
        templateId={templateId}
        onChooseTemplate={chooseTemplate}
        templateClient={templateClient}
        base={base}
        presented={presented}
        onEditsChange={setEdits}
        /*
         * Structural operations live in the same overlay as the replacements —
         * they ARE edits — so they are read out of it and written back into it.
         * Splitting them into a second piece of state would give the document
         * two owners and one of them would go stale.
         */
        structural={edits.filter((edit) => !isSetEdit(edit))}
        onStructuralChange={(next) =>
          setEdits([...next, ...edits.filter(isSetEdit)])
        }
        style={style}
        onStyleChange={setStyle}
        formats={formats}
        selectedFormat={selectedFormat}
        onFieldChange={formatSelection}
        onSelectionChange={setSelection}
        hint={
          <>
            Margins, columns and page geometry belong to the template and stay
            as they are.
          </>
        }
      />
    </div>
  );
}
