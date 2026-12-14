import { useEffect, useState, type FormEvent } from 'react';
import type {
  ApplicationSummary,
  CoverLetterSummary,
  RunSummary,
} from '@resumegraph/core';
import {
  InvalidFieldError,
  SignedOutError,
  type TrackerClient,
} from '../api.js';
import { applicantFrom, resumeFileName, type Applicant } from '../applicant.js';
import type { AutofillReport, AutofillRequest } from '../filler.js';
import {
  draftFrom,
  toNewApplication,
  trackedAs,
  type Draft,
} from '../draft.js';
import { t, type MessageKey } from '../i18n.js';
import type { RawPosting } from '../reader.js';
import { MENU, type FailedAction } from '../menu.js';

/** What the popup says about the last right-click that stopped. */
export type MenuNotice = Pick<
  FailedAction,
  'action' | 'reason' | 'applicationId'
>;

export interface PopupProps {
  /** The signed-in candidate's email, or null; resolves after any hand-off. */
  signedIn(): Promise<{ email: string | null } | null>;
  signOut(): Promise<void>;
  client: TrackerClient;
  /** Reads the active tab, or null when the page cannot be read. */
  readTab(): Promise<RawPosting | null>;
  /** Runs the form filler on the active tab; null when it cannot run. */
  autofill(request: AutofillRequest): Promise<AutofillReport | null>;
  openTab(url: string): void;
  /** Saves a PDF to the candidate's downloads. */
  download(fileName: string, base64: string): void;
  /**
   * A resume the right-click wrote in the background since the popup last
   * opened, taken once (and the icon's check cleared), or null.
   */
  takeReady?(): Promise<string | null>;
  /**
   * The right-click action that failed since the popup last opened (the
   * icon's "!" cleared), or null; it stays kept until tried again or dismissed.
   */
  takeFailure?(): Promise<MenuNotice | null>;
  /** Runs the failed right-click action again, in the background. */
  retryFailure?(): void;
  /** Forgets the failed right-click action. */
  forgetFailure?(): void;
  appUrl: string;
  extensionId: string;
}

type View =
  | { kind: 'loading' }
  | { kind: 'connect'; reason?: 'signedOut' }
  | { kind: 'unreadable' }
  | { kind: 'tracked'; application: ApplicationSummary }
  | { kind: 'form'; draft: Draft; error?: string }
  | { kind: 'saved'; id: string }
  | {
      kind: 'apply';
      resumes: RunSummary[];
      runId: string;
      /** The page asks for a cover letter; the picker shows only then. */
      asksLetter: boolean;
      letters: CoverLetterSummary[];
      /** The letter to add, or '' for none. */
      letterId: string;
      draft: Draft;
      tracked?: ApplicationSummary;
      /** Set once the job is saved from here (tailoring saves it first). */
      applicationId?: string;
      error?: string;
    }
  | {
      kind: 'filled';
      report: AutofillReport;
      runId: string;
      letterId: string;
      draft: Draft;
      /** The application to record against: tracked, or created on recording. */
      applicationId?: string;
      error?: string;
    }
  | { kind: 'noResume'; draft: Draft; tracked?: ApplicationSummary }
  | { kind: 'marked'; id: string };

/* LinkedIn's terms forbid automation on its site; the risk is the candidate's. */
const onLinkedIn = (url: string) => {
  try {
    return /(^|\.)linkedin\.com$/i.test(new URL(url).hostname);
  } catch {
    return false;
  }
};

/* A form worth filling: two contact fields, or a resume upload. */
const fillable = (form: AutofillReport | null) =>
  Boolean(form && (form.fields.length >= 2 || form.upload));

const FIELD_LABEL: Record<string, MessageKey> = {
  title: 'fieldRole',
  company: 'fieldCompany',
  location: 'fieldLocation',
  posting_text: 'fieldPosting',
};

/**
 * The extension's popup: the job on this tab, as an application the
 * candidate checks and saves. Nothing is sent until Save, and every field the
 * page filled in stays editable.
 */
export function Popup(props: PopupProps) {
  const { client, appUrl } = props;
  const [view, setView] = useState<View>({ kind: 'loading' });
  const [email, setEmail] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  /* The page this popup opened on, or the candidate's resumes. */
  const [tab, setTab] = useState<'page' | 'resumes'>('page');
  /* Just written in the background: the popup opens on it. */
  const [fresh, setFresh] = useState<string | null>(null);
  /* A right-click that failed: which one, or that it is being tried again. */
  const [failure, setFailure] = useState<MenuNotice | 'retrying' | null>(null);
  useEffect(() => {
    void props.takeFailure?.().then(setFailure);
    // Once per opening.
  }, []);
  useEffect(() => {
    void props.takeReady?.().then((runId) => {
      if (!runId) return;
      setFresh(runId);
      setTab('resumes');
    });
    // Once per opening.
  }, []);
  /* Each resume's details, read once: shown before filling, used to fill. */
  const [details, setDetails] = useState<Record<string, Applicant | 'error'>>(
    {},
  );
  const shownRun = view.kind === 'apply' ? view.runId : null;
  useEffect(() => {
    if (!shownRun || details[shownRun]) return;
    let alive = true;
    client
      .resume(shownRun)
      .then((resume) => applicantFrom(resume))
      .catch((error: unknown) => {
        if (error instanceof SignedOutError) {
          setView({ kind: 'connect', reason: 'signedOut' });
        }
        return 'error' as const;
      })
      .then(
        (found) => alive && setDetails((d) => ({ ...d, [shownRun]: found })),
      );
    return () => {
      alive = false;
    };
    // Read when the shown resume changes; the cache keeps earlier ones.
  }, [shownRun]);

  useEffect(() => {
    let alive = true;
    const signedOut = () =>
      alive && setView({ kind: 'connect', reason: 'signedOut' });
    void (async () => {
      const who = await props.signedIn().catch(() => null);
      if (!alive) return;
      if (!who) return setView({ kind: 'connect' });
      setEmail(who.email);

      /* Independent: the page, and the list it is recognised against. */
      const [raw, listed] = await Promise.all([
        props.readTab().catch(() => null),
        client.applications().then(
          (list) => ({ list }),
          (error: unknown) => ({ error }),
        ),
      ]);
      if (!alive) return;
      if (!raw) return setView({ kind: 'unreadable' });
      if ('error' in listed && listed.error instanceof SignedOutError) {
        return signedOut();
      }
      /* The list is a convenience; the form still opens without it. */
      const tracked =
        'list' in listed ? trackedAs(raw.url, listed.list) : undefined;
      const draft = draftFrom(raw);

      /* An application form here: offer to fill it. Detecting only reads. */
      const form = onLinkedIn(raw.url)
        ? null
        : await props.autofill({ mode: 'detect' }).catch(() => null);
      if (form && fillable(form)) {
        try {
          const [resumes, letters, app] = await Promise.all([
            client.resumes(),
            form.letter ? client.coverLetters().catch(() => []) : [],
            tracked ? client.application(tracked.id).catch(() => null) : null,
          ]);
          if (!alive) return;
          if (resumes.length === 0) {
            return setView({ kind: 'noResume', draft, tracked });
          }
          /* The documents already linked to this application come first. */
          const linked = [...(app?.documents ?? [])].reverse();
          const runId =
            linked.find(
              (d) =>
                d.kind === 'resume' && resumes.some((r) => r.run_id === d.id),
            )?.id ?? resumes[0].run_id;
          const letterId =
            linked.find(
              (d) =>
                d.kind === 'cover_letter' && letters.some((l) => l.id === d.id),
            )?.id ??
            letters.find((l) => l.run_id === runId)?.id ??
            '';
          return setView({
            kind: 'apply',
            resumes,
            runId,
            asksLetter: form.letter,
            letters,
            letterId,
            draft,
            tracked,
          });
        } catch (error) {
          if (error instanceof SignedOutError) return signedOut();
          /* Without the resume list there is nothing to fill with; save instead. */
        }
      }
      if (!alive) return;
      if (tracked) return setView({ kind: 'tracked', application: tracked });
      setView({ kind: 'form', draft });
    })().catch(() => alive && setView({ kind: 'unreadable' }));
    return () => {
      alive = false;
    };
    // Once per opening of the popup.
  }, []);

  const connect = () =>
    props.openTab(
      `${appUrl}/extension/connect?ext=${encodeURIComponent(props.extensionId)}`,
    );

  async function save(e: FormEvent) {
    e.preventDefault();
    if (view.kind !== 'form' || saving) return;
    setSaving(true);
    try {
      const created = await client.create(toNewApplication(view.draft));
      const note = view.draft.note.trim();
      if (note) {
        /* The job is saved either way; a note that fails is the only loss. */
        await client.addNote(created.id, note).catch(() => undefined);
      }
      setView({ kind: 'saved', id: created.id });
    } catch (error) {
      if (error instanceof SignedOutError) {
        setView({ kind: 'connect', reason: 'signedOut' });
      } else {
        const field =
          error instanceof InvalidFieldError
            ? t(FIELD_LABEL[error.field] ?? 'fieldRole')
            : null;
        setView({
          ...view,
          error: field ? t('invalidField', field) : t('failed'),
        });
      }
    } finally {
      setSaving(false);
    }
  }

  async function fill() {
    if (view.kind !== 'apply' || busy) return;
    setBusy(true);
    try {
      const known = details[view.runId];
      const applicant =
        known && known !== 'error'
          ? known
          : applicantFrom(await client.resume(view.runId));
      /* A limit or an outage on an export: fill the rest without that file. */
      const tolerate = (error: unknown) => {
        if (error instanceof SignedOutError) throw error;
        return undefined;
      };
      const [pdf, letterText, letterPdf] = await Promise.all([
        client.resumePdf(view.runId).catch(tolerate),
        view.letterId
          ? client.coverLetterText(view.letterId).catch(tolerate)
          : undefined,
        view.letterId
          ? client.coverLetterPdf(view.letterId).catch(tolerate)
          : undefined,
      ]);
      const name = resumeFileName(applicant);
      const report = await props.autofill({
        mode: 'fill',
        values: applicant,
        ...(pdf && { file: { name, base64: pdf } }),
        ...(view.letterId && {
          letter: {
            ...(letterPdf && {
              file: {
                name: name.replace(/Resume\.pdf$/, 'Cover Letter.pdf'),
                base64: letterPdf,
              },
            }),
            ...(letterText && { text: letterText }),
          },
        }),
      });
      if (!report) return setView({ ...view, error: t('fillFailed') });
      setView({
        kind: 'filled',
        report,
        runId: view.runId,
        letterId: view.letterId,
        draft: view.draft,
        applicationId: view.applicationId ?? view.tracked?.id,
      });
    } catch (error) {
      if (error instanceof SignedOutError) {
        setView({ kind: 'connect', reason: 'signedOut' });
      } else {
        setView({ ...view, error: t('fillFailed') });
      }
    } finally {
      setBusy(false);
    }
  }

  async function markApplied() {
    if (view.kind !== 'filled' || busy) return;
    setBusy(true);
    let applicationId = view.applicationId;
    try {
      if (!applicationId) {
        /* Created as saved; recording the submission moves it to applied, so
           the stage history and its date are the server's own. */
        const created = await client.create(
          toNewApplication({ ...view.draft, stage: 'saved' }),
        );
        applicationId = created.id;
      }
      await client.recordSubmission(
        applicationId,
        view.runId,
        view.letterId || undefined,
      );
      setView({ kind: 'marked', id: applicationId });
    } catch (error) {
      if (error instanceof SignedOutError) {
        setView({ kind: 'connect', reason: 'signedOut' });
      } else {
        const field =
          error instanceof InvalidFieldError
            ? t(FIELD_LABEL[error.field] ?? 'fieldRole')
            : null;
        /* Keep a created application, so trying again never makes a second. */
        setView({
          ...view,
          applicationId,
          error: field ? t('invalidField', field) : t('failed'),
        });
      }
    } finally {
      setBusy(false);
    }
  }

  /* Tailoring needs the job in the tracker: it reads the posting from there. */
  async function tailorForJob() {
    if ((view.kind !== 'apply' && view.kind !== 'noResume') || busy) return;
    setBusy(true);
    try {
      let id =
        (view.kind === 'apply' ? view.applicationId : undefined) ??
        view.tracked?.id;
      if (!id) {
        id = (
          await client.create(
            toNewApplication({ ...view.draft, stage: 'saved' }),
          )
        ).id;
        if (view.kind === 'apply') setView({ ...view, applicationId: id });
      }
      props.openTab(
        `${appUrl}/resumes/new?application=${encodeURIComponent(id)}`,
      );
    } catch (error) {
      if (error instanceof SignedOutError) {
        setView({ kind: 'connect', reason: 'signedOut' });
      } else if (view.kind === 'apply') {
        setView({ ...view, error: t('failed') });
      }
    } finally {
      setBusy(false);
    }
  }

  const saveInstead = () => {
    if (view.kind !== 'apply' && view.kind !== 'noResume') return;
    setView(
      view.tracked
        ? { kind: 'tracked', application: view.tracked }
        : { kind: 'form', draft: view.draft },
    );
  };

  const dateOf = (iso: string) => new Date(iso).toLocaleDateString();
  const resumeLabel = (r: RunSummary) => {
    const label =
      r.name ??
      r.job_label ??
      r.target_role ??
      t('untitledResume', dateOf(r.created_at));
    const score = r.match_score_after ?? r.match_score;
    return score === undefined
      ? label
      : `${label} · ${t('matchShort', String(Math.round(score)))}`;
  };
  const letterLabel = (l: CoverLetterSummary) =>
    l.target_role ?? t('letterFrom', dateOf(l.created_at));

  const salaryText = (salary: NonNullable<Draft['salary']>) => {
    const money = (n: number) =>
      new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: salary.currency,
        maximumFractionDigits: 0,
      }).format(n);
    const range =
      salary.min !== undefined && salary.max !== undefined
        ? salary.min === salary.max
          ? money(salary.min)
          : `${money(salary.min)}–${money(salary.max)}`
        : money((salary.min ?? salary.max) as number);
    const per = {
      year: t('perYear'),
      month: t('perMonth'),
      hour: t('perHour'),
    }[salary.period];
    return `${range} / ${per}`;
  };

  const edit = (patch: Partial<Draft>) =>
    view.kind === 'form' &&
    setView({ kind: 'form', draft: { ...view.draft, ...patch } });

  const openApplication = (id: string, tab?: string) =>
    props.openTab(
      `${appUrl}/applications/${encodeURIComponent(id)}${tab ? `?tab=${tab}` : ''}`,
    );

  return (
    <main className="popup">
      <header className="popup__head">
        <img className="popup__brand" src="/logo.svg" alt="" />
        <span className="popup__name">Resume Graph</span>
      </header>

      {email && view.kind !== 'connect' && (
        <div className="popup__tabs" role="tablist">
          {(['page', 'resumes'] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className="popup__tab"
              onClick={() => setTab(id)}
            >
              {id === 'page' ? t('tabPage') : t('tabResumes')}
            </button>
          ))}
        </div>
      )}

      {failure && email && view.kind !== 'connect' && (
        <div
          className="popup__notice"
          role={failure === 'retrying' ? 'status' : 'alert'}
        >
          {failure === 'retrying' ? (
            <p>{t('retrying')}</p>
          ) : failure.reason === 'noResume' || failure.reason === 'quota' ? (
            /* Not a failure: the app is needed. Nothing was spent. */
            <>
              <p className="popup__notice-title">
                {failure.reason === 'noResume'
                  ? t('needsRecordTitle')
                  : t('needsQuotaTitle')}
              </p>
              <p>
                {failure.reason === 'noResume'
                  ? t('needsRecordText')
                  : t('needsQuotaText')}
              </p>
              <div className="popup__notice-actions">
                <button
                  type="button"
                  className="btn btn--primary popup__notice-cta"
                  onClick={() => {
                    props.openTab(
                      failure.applicationId
                        ? `${appUrl}/resumes/new?application=${encodeURIComponent(failure.applicationId)}`
                        : `${appUrl}/resumes/new`,
                    );
                    props.forgetFailure?.();
                    setFailure(null);
                  }}
                >
                  {t('continueInApp')}
                </button>
                <button
                  type="button"
                  className="popup__link popup__link--quiet"
                  onClick={() => {
                    props.forgetFailure?.();
                    setFailure(null);
                  }}
                >
                  {t('dismiss')}
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                {failure.action === MENU.tailor
                  ? t('failedTailor')
                  : t('failedSave')}
              </p>
              <div className="popup__notice-actions">
                <button
                  type="button"
                  className="popup__link"
                  onClick={() => {
                    props.retryFailure?.();
                    setFailure('retrying');
                  }}
                >
                  {t('tryAgain')}
                </button>
                <button
                  type="button"
                  className="popup__link popup__link--quiet"
                  onClick={() => {
                    props.forgetFailure?.();
                    setFailure(null);
                  }}
                >
                  {t('dismiss')}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'resumes' && email && view.kind !== 'connect' ? (
        <Library
          client={client}
          appUrl={appUrl}
          openTab={props.openTab}
          download={props.download}
          label={resumeLabel}
          fresh={fresh}
          onSignedOut={() => setView({ kind: 'connect', reason: 'signedOut' })}
        />
      ) : (
        <>
          {view.kind === 'loading' && (
            <p className="popup__muted" role="status">
              {t('reading')}
            </p>
          )}

          {view.kind === 'connect' && (
            <section className="popup__panel">
              <h1>{t('connectTitle')}</h1>
              <p className="popup__muted">
                {view.reason === 'signedOut'
                  ? t('signedOut')
                  : t('connectText')}
              </p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={connect}
              >
                {t('connectButton')}
              </button>
              <p className="popup__hint">{t('connectHint')}</p>
            </section>
          )}

          {view.kind === 'unreadable' && (
            <p className="popup__muted" role="alert">
              {t('unreadable')}
            </p>
          )}

          {view.kind === 'tracked' && (
            <section className="popup__panel">
              <h1>{t('alreadyTracked')}</h1>
              <p className="popup__muted">
                <strong>{view.application.title}</strong> ·{' '}
                {view.application.company}
              </p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => openApplication(view.application.id)}
              >
                {t('openApplication')}
              </button>
            </section>
          )}

          {view.kind === 'apply' && (
            <section className="popup__panel">
              <h1>{t('applyTitle')}</h1>
              <p className="popup__muted">{t('applyText')}</p>
              <label>
                <span>{t('fieldResume')}</span>
                <select
                  value={view.runId}
                  onChange={(e) => {
                    const runId = e.target.value;
                    setView({
                      ...view,
                      runId,
                      /* The letter follows the resume it was written from. */
                      letterId:
                        view.letters.find((l) => l.run_id === runId)?.id ??
                        view.letterId,
                      error: undefined,
                    });
                  }}
                >
                  {view.resumes.map((r) => (
                    <option key={r.run_id} value={r.run_id}>
                      {resumeLabel(r)}
                    </option>
                  ))}
                </select>
              </label>

              <Details
                applicant={details[view.runId]}
                onEdit={() =>
                  props.openTab(
                    `${appUrl}/resumes/${encodeURIComponent(view.runId)}/editor`,
                  )
                }
              />

              {view.asksLetter && view.letters.length > 0 && (
                <label>
                  <span>{t('fieldLetter')}</span>
                  <select
                    value={view.letterId}
                    onChange={(e) =>
                      setView({ ...view, letterId: e.target.value })
                    }
                  >
                    <option value="">{t('noLetter')}</option>
                    {view.letters.map((l) => (
                      <option key={l.id} value={l.id}>
                        {letterLabel(l)}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {view.error && (
                <p className="popup__error" role="alert">
                  {view.error}
                </p>
              )}
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => void fill()}
                disabled={busy}
              >
                {busy ? t('filling') : t('fillButton')}
              </button>
              <div className="popup__links">
                <button
                  type="button"
                  className="popup__link"
                  onClick={() => void tailorForJob()}
                  disabled={busy}
                >
                  {t('tailorForJob')}
                </button>
                <button
                  type="button"
                  className="popup__link"
                  onClick={saveInstead}
                >
                  {t('saveInstead')}
                </button>
              </div>
            </section>
          )}

          {view.kind === 'filled' && (
            <section className="popup__panel">
              <h1>{t('filledTitle')}</h1>
              <ul className="popup__report" role="status">
                <li>
                  {view.report.fields.length > 0
                    ? t('filledCount', String(view.report.fields.length))
                    : t('nothingFilled')}
                </li>
                <li>
                  {view.report.upload ? t('attached') : t('attachYourself')}
                </li>
                {view.letterId && (
                  <li>
                    {view.report.letter
                      ? t('letterAdded')
                      : t('letterYourself')}
                  </li>
                )}
                {view.report.requiredLeft > 0 && (
                  <li>{t('requiredLeft', String(view.report.requiredLeft))}</li>
                )}
              </ul>
              <p className="popup__hint">{t('submitHint')}</p>
              {view.error && (
                <p className="popup__error" role="alert">
                  {view.error}
                </p>
              )}
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => void markApplied()}
                disabled={busy}
              >
                {busy ? t('marking') : t('markApplied')}
              </button>
            </section>
          )}

          {view.kind === 'noResume' && (
            <section className="popup__panel">
              <h1>{t('noResumeTitle')}</h1>
              <p className="popup__muted">{t('noResumeText')}</p>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => void tailorForJob()}
                disabled={busy}
              >
                {t('tailorButton')}
              </button>
              <button
                type="button"
                className="popup__link"
                onClick={saveInstead}
              >
                {t('saveInstead')}
              </button>
            </section>
          )}

          {view.kind === 'marked' && (
            <section className="popup__panel" role="status">
              <h1>{t('markedApplied')}</h1>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => openApplication(view.id)}
              >
                {t('openApplication')}
              </button>
            </section>
          )}

          {view.kind === 'saved' && (
            <section className="popup__panel" role="status">
              <h1>{t('saved')}</h1>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => openApplication(view.id)}
              >
                {t('openApplication')}
              </button>
            </section>
          )}

          {view.kind === 'form' && (
            <form className="popup__form" onSubmit={save} noValidate>
              <h1>{t('formTitle')}</h1>
              <label>
                <span>{t('fieldRole')}</span>
                <input
                  value={view.draft.title}
                  onChange={(e) => edit({ title: e.target.value })}
                  required
                  maxLength={200}
                />
              </label>
              <label>
                <span>{t('fieldCompany')}</span>
                <input
                  value={view.draft.company}
                  onChange={(e) => edit({ company: e.target.value })}
                  required
                  maxLength={200}
                />
              </label>
              <div className="popup__row">
                <label>
                  <span>{t('fieldLocation')}</span>
                  <input
                    value={view.draft.location}
                    onChange={(e) => edit({ location: e.target.value })}
                    maxLength={200}
                  />
                </label>
                <label>
                  <span>{t('fieldWorkMode')}</span>
                  <select
                    value={view.draft.work_mode}
                    onChange={(e) =>
                      edit({ work_mode: e.target.value as Draft['work_mode'] })
                    }
                  >
                    <option value="">{t('workModeAny')}</option>
                    <option value="remote">{t('workModeRemote')}</option>
                    <option value="hybrid">{t('workModeHybrid')}</option>
                    <option value="onsite">{t('workModeOnsite')}</option>
                  </select>
                </label>
              </div>
              <fieldset>
                <legend>{t('fieldStage')}</legend>
                <div className="popup__segmented">
                  {(['applied', 'saved'] as const).map((stage) => (
                    <label
                      key={stage}
                      data-on={view.draft.stage === stage || undefined}
                    >
                      <input
                        type="radio"
                        name="stage"
                        value={stage}
                        checked={view.draft.stage === stage}
                        onChange={() => edit({ stage })}
                      />
                      {stage === 'applied'
                        ? t('stageApplied')
                        : t('stageSaved')}
                    </label>
                  ))}
                </div>
              </fieldset>
              {view.draft.salary && (
                <p className="popup__hint">
                  {t('salaryFound', salaryText(view.draft.salary))}
                </p>
              )}
              <label>
                <span>{t('fieldNote')}</span>
                <textarea
                  value={view.draft.note}
                  onChange={(e) => edit({ note: e.target.value })}
                  rows={2}
                  maxLength={2000}
                />
              </label>
              <p className="popup__hint">
                {view.draft.posting_text
                  ? t('postingFound')
                  : t('postingMissing')}
              </p>
              {view.error && (
                <p className="popup__error" role="alert">
                  {view.error}
                </p>
              )}
              <button
                type="submit"
                className="btn btn--primary"
                disabled={saving}
              >
                {saving ? t('saving') : t('save')}
              </button>
            </form>
          )}
        </>
      )}

      {email && view.kind !== 'connect' && (
        <footer className="popup__foot">
          <span>{t('signedInAs', email)}</span>
          <button
            type="button"
            className="popup__link"
            onClick={() =>
              void props.signOut().then(() => setView({ kind: 'connect' }))
            }
          >
            {t('signOut')}
          </button>
        </footer>
      )}
    </main>
  );
}

type DetailGroup = {
  title: MessageKey;
  rows: { label: MessageKey; value: (a: Applicant) => string | undefined }[];
};

/** Every detail on its own row, each exactly as a form field wants it. */
const DETAIL_GROUPS: DetailGroup[] = [
  {
    title: 'detailsGroupContact',
    rows: [
      { label: 'detailFirstName', value: (a) => a.firstName },
      { label: 'detailLastName', value: (a) => a.lastName },
      { label: 'detailFullName', value: (a) => a.fullName },
      { label: 'detailEmail', value: (a) => a.email },
      { label: 'detailPhone', value: (a) => a.phone },
    ],
  },
  {
    title: 'detailsGroupLocation',
    rows: [
      { label: 'detailLocation', value: (a) => a.location },
      { label: 'detailCity', value: (a) => a.city },
      { label: 'detailRegion', value: (a) => a.region },
      { label: 'detailCountry', value: (a) => a.country },
    ],
  },
  {
    title: 'detailsGroupLinks',
    rows: [
      { label: 'detailLinkedin', value: (a) => a.linkedin },
      { label: 'detailGithub', value: (a) => a.github },
      { label: 'detailWebsite', value: (a) => a.website },
    ],
  },
  {
    title: 'detailsGroupWork',
    rows: [
      { label: 'detailTitle', value: (a) => a.currentTitle },
      { label: 'detailCompany', value: (a) => a.currentCompany },
    ],
  },
  {
    title: 'detailsGroupEducation',
    rows: [
      { label: 'detailSchool', value: (a) => a.school },
      { label: 'detailDegree', value: (a) => a.degree },
      { label: 'detailField', value: (a) => a.discipline },
      { label: 'detailGradYear', value: (a) => a.graduationYear },
    ],
  },
];

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* An unfocused popup refuses the async clipboard; a selection still works. */
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    return done;
  }
}

const CopyIcon = ({ done }: { done: boolean }) => (
  <svg
    className="popup__detail-icon"
    viewBox="0 0 24 24"
    width="16"
    height="16"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {done ? (
      <path d="M20 6 9 17l-5-5" />
    ) : (
      <>
        <rect x="9" y="9" width="13" height="13" rx="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </>
    )}
  </svg>
);

/**
 * What the form receives, before anything is filled, one detail per row:
 * a click copies it exactly, for a field the filler cannot reach. A detail
 * the resume lacks is named, so the gap is fixed at its source.
 */
function Details(props: {
  applicant: Applicant | 'error' | undefined;
  onEdit(): void;
}) {
  const { applicant } = props;
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<MessageKey | null>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const ready = applicant && applicant !== 'error' ? applicant : null;
  const groups = open ? DETAIL_GROUPS : DETAIL_GROUPS.slice(0, 1);
  const total = ready
    ? DETAIL_GROUPS.flatMap((g) => g.rows).filter((r) => r.value(ready)).length
    : 0;

  return (
    <section className="popup__details" aria-label={t('detailsFrom')}>
      <div className="popup__details-top">
        <p className="popup__details-head">{t('detailsFrom')}</p>
        {ready && (
          <span
            className="popup__details-hint"
            data-copied={copied ? true : undefined}
            aria-hidden="true"
          >
            {copied ? `✓ ${t('copied')}` : t('detailsCopyHint')}
          </span>
        )}
      </div>
      {applicant === undefined && (
        <p className="popup__muted" role="status">
          {t('loadingDetails')}
        </p>
      )}
      {applicant === 'error' && (
        <p className="popup__muted">{t('detailsUnavailable')}</p>
      )}
      {ready &&
        groups.map((group) => (
          <div key={group.title} className="popup__detail-group">
            <p className="popup__detail-title">{t(group.title)}</p>
            <ul className="popup__detail-list">
              {group.rows.map(({ label, value }) => {
                const shown = value(ready);
                return (
                  <li key={label}>
                    {shown ? (
                      <button
                        type="button"
                        className="popup__detail"
                        data-copied={copied === label || undefined}
                        aria-label={`${t('copyDetail', t(label))}: ${shown}`}
                        title={shown}
                        onClick={() =>
                          void copyText(shown).then(
                            (ok) => ok && setCopied(label),
                          )
                        }
                      >
                        <span className="popup__detail-text">
                          <span className="popup__detail-label">
                            {t(label)}
                          </span>
                          <span className="popup__detail-value">
                            {shown.replace(/^https?:\/\/(www\.)?/i, '')}
                          </span>
                        </span>
                        <CopyIcon done={copied === label} />
                      </button>
                    ) : (
                      <div className="popup__detail" data-missing>
                        <span className="popup__detail-text">
                          <span className="popup__detail-label">
                            {t(label)}
                          </span>
                          <span className="popup__detail-value">
                            {t('notInResume')}
                          </span>
                        </span>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      <p className="popup__sr" role="status" aria-live="polite">
        {copied ? t('copied') : ''}
      </p>
      <div className="popup__details-actions">
        {ready && (
          <button
            type="button"
            className="popup__link"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? t('detailsShowLess') : t('detailsShowAll', String(total))}
          </button>
        )}
        <button
          type="button"
          className="popup__link popup__link--quiet"
          onClick={props.onEdit}
        >
          {t('editDetails')}
        </button>
      </div>
    </section>
  );
}

/**
 * The candidate's resumes: every one in the library, newest first, to
 * download as the PDF the app would give them or to open in the app. One still
 * waiting for answers opens on its questions.
 */
function Library(props: {
  client: TrackerClient;
  appUrl: string;
  openTab(url: string): void;
  download(fileName: string, base64: string): void;
  label(r: RunSummary): string;
  /** Written in the background since the popup last opened. */
  fresh?: string | null;
  onSignedOut(): void;
}) {
  const { client, appUrl } = props;
  const [items, setItems] = useState<RunSummary[] | null | 'error'>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  /* Read on opening, and again every few seconds only while one of them is
     still being written, so a background resume appears when it is ready. */
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = () =>
      client
        .library()
        .then((list) => {
          if (!alive) return;
          setItems(list);
          if (
            list.some((r) => r.status === 'analyzing' || r.status === 'writing')
          ) {
            timer = setTimeout(look, 5_000);
          }
        })
        .catch((error: unknown) => {
          if (error instanceof SignedOutError) props.onSignedOut();
          else if (alive) setItems('error');
        });
    void look();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // Once per opening of the tab.
  }, []);

  async function download(r: RunSummary) {
    if (pending) return;
    setPending(r.run_id);
    setFailed(null);
    try {
      const pdf = await client.resumePdf(r.run_id);
      const name = props
        .label(r)
        .replace(/[\\/:*?"<>|·]+/g, ' ')
        .trim();
      props.download(`${name || 'Resume'}.pdf`, pdf);
    } catch (error) {
      if (error instanceof SignedOutError) props.onSignedOut();
      else setFailed(r.run_id);
    } finally {
      setPending(null);
    }
  }

  const open = (r: RunSummary) =>
    props.openTab(
      `${appUrl}/resumes/${encodeURIComponent(r.run_id)}${
        r.status === 'awaiting_answers' ? '/interview' : ''
      }`,
    );

  const status = (r: RunSummary): string | null =>
    r.status === 'done'
      ? null
      : r.status === 'awaiting_answers'
        ? t('statusAnswers')
        : r.status === 'failed'
          ? t('statusFailed')
          : t('statusWorking');

  return (
    <section className="popup__panel" aria-label={t('tabResumes')}>
      {items === null && (
        <p className="popup__muted" role="status">
          {t('loadingResumes')}
        </p>
      )}
      {items === 'error' && (
        <p className="popup__error" role="alert">
          {t('resumesFailed')}
        </p>
      )}
      {Array.isArray(items) && items.length === 0 && (
        <p className="popup__muted">{t('resumesEmpty')}</p>
      )}
      {Array.isArray(items) && items.length > 0 && (
        <ul className="popup__list">
          {items.map((r) => (
            <li
              key={r.run_id}
              data-fresh={r.run_id === props.fresh || undefined}
            >
              <div className="popup__item">
                <strong>
                  {r.run_id === props.fresh && (
                    <span className="popup__new">{t('newBadge')}</span>
                  )}
                  {props.label(r)}
                </strong>
                <span className="popup__muted">
                  {status(r) ?? new Date(r.created_at).toLocaleDateString()}
                </span>
                {failed === r.run_id && (
                  <span className="popup__error" role="alert">
                    {t('downloadFailed')}
                  </span>
                )}
              </div>
              <div className="popup__actions">
                {r.status === 'done' && (
                  <button
                    type="button"
                    className="popup__link"
                    onClick={() => void download(r)}
                    disabled={pending !== null}
                    aria-label={t('downloadNamed', props.label(r))}
                  >
                    {pending === r.run_id ? (
                      t('downloading')
                    ) : (
                      <>
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="M8 2.5v8m0 0L4.75 7.25M8 10.5l3.25-3.25M3 13.5h10" />
                        </svg>
                        {t('download')}
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  className="popup__link"
                  onClick={() => open(r)}
                  aria-label={t('openNamed', props.label(r))}
                >
                  {t('open')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="btn btn--primary"
        onClick={() => props.openTab(`${appUrl}/resumes`)}
      >
        {t('openApp')}
      </button>
    </section>
  );
}
