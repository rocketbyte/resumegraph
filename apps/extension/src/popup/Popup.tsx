import { useEffect, useState, type FormEvent } from 'react';
import type { ApplicationSummary } from '@resumegraph/core';
import {
  InvalidFieldError,
  SignedOutError,
  type TrackerClient,
} from '../api.js';
import {
  draftFrom,
  toNewApplication,
  trackedAs,
  type Draft,
} from '../draft.js';
import { t, type MessageKey } from '../i18n.js';
import type { RawPosting } from '../reader.js';

export interface PopupProps {
  /** The signed-in candidate's email, or null; resolves after any hand-off. */
  signedIn(): Promise<{ email: string | null } | null>;
  signOut(): Promise<void>;
  client: TrackerClient;
  /** Reads the active tab, or null when the page cannot be read. */
  readTab(): Promise<RawPosting | null>;
  openTab(url: string): void;
  appUrl: string;
  extensionId: string;
}

type View =
  | { kind: 'loading' }
  | { kind: 'connect'; reason?: 'signedOut' }
  | { kind: 'unreadable' }
  | { kind: 'tracked'; application: ApplicationSummary }
  | { kind: 'form'; draft: Draft; error?: string }
  | { kind: 'saved'; id: string };

const FIELD_LABEL: Record<string, MessageKey> = {
  title: 'fieldRole',
  company: 'fieldCompany',
  location: 'fieldLocation',
  posting_text: 'fieldPosting',
};

/**
 * The extension's popup (#141): the job on this tab, as an application the
 * candidate checks and saves. Nothing is sent until Save, and every field the
 * page filled in stays editable.
 */
export function Popup(props: PopupProps) {
  const { client, appUrl } = props;
  const [view, setView] = useState<View>({ kind: 'loading' });
  const [email, setEmail] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const who = await props.signedIn();
      if (!alive) return;
      if (!who) return setView({ kind: 'connect' });
      setEmail(who.email);
      const raw = await props.readTab();
      if (!alive) return;
      if (!raw) return setView({ kind: 'unreadable' });
      try {
        const tracked = trackedAs(raw.url, await client.applications());
        if (!alive) return;
        if (tracked) return setView({ kind: 'tracked', application: tracked });
      } catch (error) {
        if (error instanceof SignedOutError) {
          return alive && setView({ kind: 'connect', reason: 'signedOut' });
        }
        /* The list is a convenience; the form still opens without it. */
      }
      if (alive) setView({ kind: 'form', draft: draftFrom(raw) });
    })();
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
        <span className="popup__brand" aria-hidden="true">
          RG
        </span>
        <span className="popup__name">Resume Graph</span>
      </header>

      {view.kind === 'loading' && (
        <p className="popup__muted" role="status">
          {t('reading')}
        </p>
      )}

      {view.kind === 'connect' && (
        <section className="popup__panel">
          <h1>{t('connectTitle')}</h1>
          <p className="popup__muted">
            {view.reason === 'signedOut' ? t('signedOut') : t('connectText')}
          </p>
          <button type="button" className="btn btn--primary" onClick={connect}>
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
                  {stage === 'applied' ? t('stageApplied') : t('stageSaved')}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="popup__hint">
            {view.draft.posting_text ? t('postingFound') : t('postingMissing')}
          </p>
          {view.error && (
            <p className="popup__error" role="alert">
              {view.error}
            </p>
          )}
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? t('saving') : t('save')}
          </button>
        </form>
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
