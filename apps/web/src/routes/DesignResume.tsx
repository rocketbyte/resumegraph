import { Link, useParams } from 'react-router-dom';
import type { AccountClient, ResumeClient } from '../api.js';
import { Alert, Button, Card, Icon, Spinner } from '../ui/index.js';
import { FormatToolbar } from '../features/template/FormatToolbar.js';
import { TemplateEditor } from '../features/template/TemplateEditor.js';
import { TemplateRail } from '../features/template/TemplateRail.js';
import {
  useDesignerState,
  usePresentedResume,
} from '../features/template/useDesignerState.js';
import '../features/template/designer.css';

export interface DesignResumeProps {
  /** Injectable for tests; defaults to the real fetch-backed clients. */
  client?: ResumeClient;
  accountClient?: AccountClient;
}

const STATUS_TEXT = {
  idle: 'All changes saved.',
  dirty: 'Unsaved changes.',
  saving: 'Saving…',
  saved: 'Saved.',
  error: 'Couldn’t save. Your edits are still here — try again.',
} as const;

/**
 * `/resumes/:id/design` — the template designer.
 *
 * The candidate picks a template and corrects the text; the design is not
 * theirs to change and is not reachable from here. Nothing on this route calls a
 * model: the resume was written once, and presenting it is arithmetic over data
 * the run already paid for.
 */
export function DesignResume({ client, accountClient }: DesignResumeProps) {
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
          <h1>Design</h1>
        </header>
        <Card>
          <p className="muted">
            This resume is <strong>{run.status}</strong> — there is nothing to
            design yet.
          </p>
          <Link to={`/resumes/${id}`}>Back to the resume</Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="section">
      <header className="section__head">
        <h1>Design</h1>
        <Link to={`/resumes/${id}`}>Back to the resume</Link>
      </header>

      <div className="designer">
        <TemplateRail selected={templateId} onSelect={chooseTemplate} />

        <div className="designer__main">
          <div className="designer__bar">
            <span
              className="designer__status"
              role="status"
              data-tone={status === 'error' ? 'error' : undefined}
            >
              {STATUS_TEXT[status]}
            </span>

            <Button
              onClick={() => void save()}
              loading={status === 'saving'}
              disabled={status === 'saving' || status === 'idle'}
              iconLeft={<Icon name="check" size={16} />}
            >
              Save
            </Button>

            {canExport ? (
              <Button
                variant="secondary"
                onClick={() => window.print()}
                iconLeft={<Icon name="description" size={16} />}
              >
                Print / Save as PDF
              </Button>
            ) : (
              // Told what unlocks it and given the way there, rather than shown a
              // control that quietly does nothing.
              <Link className="designer__hint" to="/plans?plan=starter">
                Exporting your designed resume is included from Starter →
              </Link>
            )}
          </div>

          <FormatToolbar
            style={style}
            onStyleChange={setStyle}
            selected={selectedFormat}
            onFieldChange={formatSelection}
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
