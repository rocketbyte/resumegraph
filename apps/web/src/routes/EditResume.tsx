import { FloatingBack } from '../components/FloatingBack.js';
import { statusLabel } from '../documentStatus.js';
import { useEffect, useMemo, useState } from 'react';
import { createCareerProfileClient, createResumeClient } from '../api.js';
import { useExportPdf } from '../features/template/useExportPdf.js';
import { Link, useParams } from 'react-router-dom';
import { asResumeObject, type ResumeObject } from '@resumegraph/core';
import { DocumentAutosaveProvider } from '@resumekit/react';
import type {
  AccountClient,
  CareerProfileClient,
  ResumeClient,
  TemplateClient,
} from '../api.js';
import { DocumentWorkbench } from '../features/template/DocumentWorkbench.js';
import { useSidebarClaim } from '../shell/SidebarCollapse.js';
import { DownloadMenu } from '../features/template/DownloadMenu.js';
import { RenameDialog } from '../components/RenameDialog.js';
import { titleOfView } from '../documentTitle.js';
import { downloadResumeText } from '../features/template/downloadResume.js';
import {
  useDesignerState,
  usePresentedResume,
} from '../features/template/useDesignerState.js';
import { m, rich } from '../i18n/index.js';
import { IconCheck, IconDeviceFloppy, IconPencil } from '@tabler/icons-react';
import { Alert } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { LoadingState } from '@/components/LoadingState';
import { Card } from '@/components/Card';
import { PAGE, PAGE_HEAD, PAGE_TITLE } from '@/components/page';

export interface EditResumeProps {
  /** Injectable for tests; defaults to the real fetch-backed clients. */
  client?: ResumeClient;
  accountClient?: AccountClient;
  /** Injectable for tests; supplies the templates the rail offers. */
  templateClient?: TemplateClient;
  /** Injectable for tests; the career profile entries can be added from. */
  profileClient?: CareerProfileClient;
}

/**
 * What the save state says, per state.
 *
 * `dirty` no longer says "Save changes", because nothing is being asked of the
 * candidate: the document stores itself, and the only honest reading of that
 * moment is that the write has not happened yet. The wording is the difference
 * between a control and a report — and this is now a report.
 */
const SAVE_LABEL = {
  idle: m.save_all_saved,
  dirty: m.save_not_saved,
  saving: m.common_saving,
  saved: m.save_all_saved,
  error: m.save_failed,
} as const;

/**
 * `/resumes/:id/editor` — where a candidate edits their resume.
 *
 * The screen leads with the DOCUMENT. Its own title block, a second "back" link
 * beside the shell's, a lone save bar and a hint line used to occupy the first
 * ~370px, so the thing the page exists to show started below four bands of
 * chrome. Save and export now sit at the end of the one action bar, where a
 * document editor puts them.
 *
 * Nothing on this route calls a model: the resume was written once, and
 * presenting it is arithmetic over data the run already paid for.
 *
 * And nothing on it is saved by hand. The document reports its own changes —
 * `useCollection` when a bullet or a role is added, removed or moved, the text
 * nodes a second after typing stops — so the save control had become a button
 * that was disabled every time you looked at it. What is left in its place is
 * the STATE, which is the only part a candidate ever read: whether their work
 * is safe. It becomes a control again in exactly one case, a failed write,
 * because that is the one case where there is something for a person to do.
 */
export function EditResume({
  client,
  accountClient,
  templateClient,
  profileClient,
}: EditResumeProps) {
  const { id } = useParams<{ id: string }>();
  const {
    run,
    loadFailed,
    templateId,
    edits,
    status,
    watermarked,
    style,
    formats,
    selectedFormat,
    structural,
    setStructural,
    sectionSpacing,
    setSpace,
    language,
    setLanguage,
    photo,
    setPhoto,
    watermark,
    setWatermark,
    brandMarks,
    setEdits,
    setStyle,
    setSelection,
    formatSelection,
    chooseTemplate,
    save,
    autosave,
  } = useDesignerState(id, client, accountClient);

  /*
   * The export client, resolved the same way the designer resolves its own —
   * injected in tests, the real fetch-backed client otherwise. Memoized because
   * `useExportPdf` closes over it, and a new client each render would be a new
   * callback each render.
   */
  const resumeClient = useMemo(() => client ?? createResumeClient(), [client]);

  /*
   * The career profile, so an entry can offer the profile's roles, courses and
   * the rest that this resume does not carry. Read once; a failure or no
   * profile leaves it null, which simply withdraws the offer.
   */
  const [library, setLibrary] = useState<ResumeObject | null>(null);
  useEffect(() => {
    let alive = true;
    (profileClient ?? createCareerProfileClient())
      .getCareerProfile()
      .then((profile) => alive && setLibrary(profile?.resume ?? null))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [profileClient]);

  /*
   * Renaming, from the editor as well as from the library card.
   *
   * The control is in the ACTIONS row rather than in a title block, because
   * this screen deliberately has no header band — one was removed for being
   * chrome above the thing the page exists to show — and adding a heading back
   * to hang a rename off would undo that for a control that fits beside the
   * save state.
   *
   * `renamed` is the name as it stands after a rename here: `undefined` while
   * the loaded run's own name is still current, and `null` once it has been
   * cleared. Three states rather than two, because "cleared" and "not touched"
   * title the document differently and a single `string | null` could not tell
   * them apart.
   */
  const [renaming, setRenaming] = useState(false);
  const [renamed, setRenamed] = useState<string | null | undefined>(undefined);
  const { status: exportStatus, exportPdf } = useExportPdf(resumeClient);

  /*
   * Widened: the writer's schema omits `custom_sections`, and the editor works
   * against the full resume the templates render.
   *
   * Memoized on the writer's output, which changes once — when the run loads.
   * `asResumeObject` re-parses through Zod and hands back a NEW object, so
   * without this the base was a different resume, by identity, on every render:
   * a new prop on the memoized editor, a new authoring context for every
   * collection, and the whole document re-rendered for each character typed.
   */
  const written = run?.result?.resume_object;
  const base = useMemo(
    () => (written ? asResumeObject(written) : null),
    [written],
  );
  const presented = usePresentedResume(run, edits, templateId);
  /* What the PDF will carry: the candidate's mark, then the server's (#169). */
  const watermarks = useMemo(
    () => [...(watermark ? [watermark] : []), ...brandMarks],
    [watermark, brandMarks],
  );

  /*
   * The editor takes the sidebar's width for as long as it has a document.
   *
   * Claimed on `presented`, not on mount: while this route is still loading it
   * may yet turn out to be the failure card or the "nothing to edit yet" card,
   * and moving the shell for a screen that never becomes an editor is a
   * flinch. Waiting until the document is actually on the page also means the
   * rail closes into a screen that is finished settling rather than during it.
   *
   * Released automatically when the route unmounts, which restores whatever the
   * candidate had chosen — collapsed stays collapsed, open comes back open.
   * Claiming costs this component no re-render; see `useSidebarClaim`.
   */
  useSidebarClaim(Boolean(presented && base));

  if (loadFailed) {
    return (
      <div data-slot="page" className={PAGE}>
        <Alert variant="destructive">{m.saved_load_failed()}</Alert>
      </div>
    );
  }

  /* The page arrives whole: nothing but the wait until the resume is here. */
  if (!run) return <LoadingState label={m.saved_loading()} />;

  // A run that produced no tailored resume has nothing to design. Say what its
  // status is rather than offering an editor over nothing.
  if (!base || !presented) {
    return (
      <div data-slot="page" className={PAGE}>
        <header className={PAGE_HEAD}>
          <h1 className={PAGE_TITLE}>{m.editor_title()}</h1>
        </header>
        <Card>
          <p className="text-(--color-text-muted)">
            {rich(m.editor_nothing_yet, {
              status: <strong>{statusLabel(run.status)}</strong>,
            })}
          </p>
          <Link to={`/resumes/${id}`}>{m.editor_back_to_resume()}</Link>
        </Card>
      </div>
    );
  }

  /*
   * The run as this screen now understands it: the loaded document, with a name
   * renamed HERE taking precedence over the one it was loaded with. `renamed`
   * being `null` is a cleared name, which is why the spread removes the key
   * rather than setting it to an empty string.
   */
  const current =
    renamed === undefined
      ? run
      : { ...run, ...(renamed ? { name: renamed } : { name: undefined }) };

  return (
    <div data-slot="page" className={PAGE}>
      {/*
       * The way back to the PREVIEW, pinned rather than in the flow.
       *
       * Named for where it lands, not for what it leaves. "Resume" was the
       * subject of the whole editor, so a control wearing that word said
       * nothing about where pressing it went; `/resumes/:id` is the preview,
       * and its stage is already labelled "Resume preview".
       *
       * This screen deliberately has no header band — a second "back" link was
       * removed from it for being chrome above the thing the page exists to
       * show — which left the rail as the only exit, and the rail collapses to
       * 5rem. Two pages down a long resume there was nothing on screen that
       * went anywhere.
       */}
      <FloatingBack to={`/resumes/${id}`} label={m.editor_preview()} />

      {renaming && id && (
        <RenameDialog
          open
          runId={id}
          title={titleOfView(current)}
          {...(current.name ? { name: current.name } : {})}
          client={resumeClient}
          onClose={() => setRenaming(false)}
          onRenamed={(_runId, name) => setRenamed(name)}
        />
      )}

      {/*
       * Saving reaches the document through CONTEXT, not through the workbench
       * and the editor and the nodes below them.
       *
       * The panel does not save anything and the editor does not save anything
       * — every component that has something to store is a field or a
       * collection, several levels down — so a prop would have been threaded
       * through two components that exist to lay out a screen, purely to arrive
       * somewhere else. The provider is mounted where the capability is owned,
       * and read where it is used. It is also why this costs nothing per
       * keystroke: the value never changes identity, so no consumer ever
       * re-renders on account of it.
       */}
      <DocumentAutosaveProvider value={autosave}>
        <DocumentWorkbench
          library={library}
          actions={
            <>
              {/*
               * Renaming, at the HEAD of this row rather than inside it.
               *
               * The save state and the download sit together and nothing goes
               * between them — a pairing rewritten three times and guarded by a
               * test, because the row must not change shape as the document
               * saves. This is a third control in the same row, so it goes
               * before the pair rather than through it.
               *
               * It is here at all because this screen deliberately has no
               * header band: one was removed for being chrome above the thing
               * the page exists to show, and a document title added back to
               * hang a rename off would undo that for a control that fits in a
               * row which already exists.
               */}
              <button
                type="button"
                className="inline-flex items-center justify-center gap-[3px] w-[1.875rem] h-[1.875rem] text-(--color-text-muted) bg-(--color-surface) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)] cursor-pointer shadow-(--shadow-sm) [transition:background_var(--dur-fast)_var(--ease-out),_box-shadow_var(--dur-fast)_var(--ease-out),_transform_var(--dur-fast)_var(--ease-out)] p-0 hover:not-disabled:text-(--color-text) hover:not-disabled:bg-(--color-surface-2) hover:not-disabled:shadow-(--shadow-md) hover:not-disabled:[transform:translateY(-1px)] active:not-disabled:shadow-none active:not-disabled:[transform:translateY(0)] disabled:shadow-none disabled:text-(--color-text-subtle) disabled:cursor-default disabled:opacity-[0.55] motion-reduce:[transition:none] motion-reduce:hover:not-disabled:[transform:none] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] data-pending:text-(--color-on-accent) data-pending:bg-(--color-accent) data-pending:border-(--color-accent) data-[tone=error]:text-(--color-on-danger) data-[tone=error]:bg-(--color-danger-fill) data-[tone=error]:border-(--color-danger-fill)"
                aria-label={m.editor_rename_doc()}
                title={m.editor_rename()}
                onClick={() => setRenaming(true)}
              >
                <IconPencil size={16} />
              </button>

              {/*
               * The state, for assistive tech. Still a live region and still the
               * same words, because relocating or demoting a control is exactly
               * the change that quietly leaves the announcement behind.
               */}
              <span className="sr-only" role="status">
                {SAVE_LABEL[status]()}
              </span>

              {status === 'error' ? (
                /*
                 * The one state that is a CONTROL.
                 *
                 * Autosave stops after a failure rather than retrying on a timer:
                 * a server refusing writes should be asked again when a person
                 * decides to, not sixty times a minute while they read the
                 * message. The next edit resumes it on its own, and this is the
                 * way to ask without inventing one.
                 */
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-[3px] w-[1.875rem] h-[1.875rem] text-(--color-text-muted) bg-(--color-surface) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)] cursor-pointer shadow-(--shadow-sm) [transition:background_var(--dur-fast)_var(--ease-out),_box-shadow_var(--dur-fast)_var(--ease-out),_transform_var(--dur-fast)_var(--ease-out)] p-0 hover:not-disabled:text-(--color-text) hover:not-disabled:bg-(--color-surface-2) hover:not-disabled:shadow-(--shadow-md) hover:not-disabled:[transform:translateY(-1px)] active:not-disabled:shadow-none active:not-disabled:[transform:translateY(0)] disabled:shadow-none disabled:text-(--color-text-subtle) disabled:cursor-default disabled:opacity-[0.55] motion-reduce:[transition:none] motion-reduce:hover:not-disabled:[transform:none] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] data-pending:text-(--color-on-accent) data-pending:bg-(--color-accent) data-pending:border-(--color-accent) data-[tone=error]:text-(--color-on-danger) data-[tone=error]:bg-(--color-danger-fill) data-[tone=error]:border-(--color-danger-fill)"
                  data-tone="error"
                  aria-label={SAVE_LABEL.error()}
                  title={SAVE_LABEL.error()}
                  onClick={() => void save()}
                >
                  <IconDeviceFloppy size={16} />
                </button>
              ) : (
                /*
                 * Not a button, and deliberately not one that is merely disabled.
                 * A disabled button is still a button — it is offering something
                 * and refusing it in the same breath — and there is nothing here
                 * to offer. `aria-hidden` because the live region above already
                 * says this, and saying it twice is how a screen reader gets
                 * noisy.
                 */
                <span
                  className="inline-flex items-center justify-center w-[1.875rem] h-[1.875rem] text-(--color-text-subtle) cursor-default data-[state=idle]:text-(--color-success) data-[state=idle]:opacity-[0.75] data-[state=saved]:text-(--color-success) data-[state=saved]:opacity-[0.75] data-[state=saving]:text-(--color-text-muted) data-[state=dirty]:text-(--color-text-muted)"
                  data-state={status}
                  title={SAVE_LABEL[status]()}
                  aria-hidden="true"
                >
                  {/*
                   * A loader ONLY while a write is actually in flight.
                   *
                   * `dirty` used to spin too, and it made the indicator look
                   * broken: a candidate is dirty for as long as they are
                   * typing, so the loader ran for the whole sentence and the
                   * settle delay after it, and the honest report "a write is
                   * coming" read as "this has been loading for a minute".
                   * Motion is for the part that is genuinely under way;
                   * not-yet-written is a state, and states are drawn still.
                   */}
                  {status === 'saving' ? (
                    <Spinner />
                  ) : status === 'dirty' ? (
                    <IconDeviceFloppy size={16} />
                  ) : (
                    <IconCheck size={16} />
                  )}
                </span>
              )}

              <DownloadMenu
                watermarked={watermarked}
                exporting={exportStatus.state === 'running'}
                onExportPdf={() => exportPdf(run)}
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
           * two owners and one of them would go stale. Both halves come from the
           * hook already memoized: they are a memo key and an effect dependency
           * down the tree, and deriving them inline here was re-rendering the
           * whole resume once per keystroke.
           */
          structural={structural}
          onStructuralChange={setStructural}
          style={style}
          onStyleChange={setStyle}
          formats={formats}
          selectedFormat={selectedFormat}
          onFieldChange={formatSelection}
          onSelectionChange={setSelection}
          sectionSpacing={sectionSpacing}
          onSpaceChange={setSpace}
          language={language}
          onLanguageChange={setLanguage}
          photo={photo}
          onPhotoChange={setPhoto}
          watermark={watermark}
          onWatermarkChange={setWatermark}
          watermarks={watermarks}
        />
      </DocumentAutosaveProvider>
    </div>
  );
}
