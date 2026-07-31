import { Link, useParams } from 'react-router-dom';
import type { ResumeEdits, RunView } from '@cvgs/core';
import type { AccountClient, ResumeClient, TemplateClient } from '../api.js';
import {
  presentedResumeText,
  resumeFileName,
} from '../features/tailor/resumeText.js';
import { Alert, Card, Icon, Spinner } from '../ui/index.js';
import { DownloadMenu } from '../features/template/DownloadMenu.js';
import { FormatToolbar } from '../features/template/FormatToolbar.js';
import { TemplateEditor } from '../features/template/TemplateEditor.js';
import { TemplateRail } from '../features/template/TemplateRail.js';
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

/** Hands the presented resume to the browser as a .txt download. */
function downloadText(run: RunView, edits: ResumeEdits, templateId: string) {
  const text = presentedResumeText(run, edits, templateId);
  if (!text || !run.result) return;
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = resumeFileName(run.result, 'txt');
  link.click();
  URL.revokeObjectURL(url);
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

  const base = run?.result?.resume_object ?? null;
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
        <Card>
          <p className="muted">
            <Spinner /> Loading…
          </p>
        </Card>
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
      <div className="designer">
        <TemplateRail
          selected={templateId}
          onSelect={chooseTemplate}
          client={templateClient}
        />

        <div className="designer__main">
          <FormatToolbar
            style={style}
            onStyleChange={setStyle}
            selected={selectedFormat}
            onFieldChange={formatSelection}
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
                  onExportText={() => downloadText(run, edits, templateId)}
                />
              </>
            }
          />

          <p className="designer__hint">
            Click any line to edit it, then format it above. Margins, columns
            and page geometry belong to the template and stay as they are.
          </p>

          <div className="designer__canvas">
            {/*
             * Remounting on template change is what re-projects the same resume
             * and the same overlay through a different renderer — the overlay is
             * template-independent, so nothing is lost across the switch.
             */}
            <TemplateEditor
              key={`${run.run_id}:${templateId}`}
              templateId={templateId}
              base={base}
              presented={presented}
              onEditsChange={setEdits}
              style={style}
              formats={formats}
              onSelectionChange={setSelection}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
