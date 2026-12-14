import { APPLICATION_LIMITS } from '@resumegraph/core';
import { SignedOutError, type TrackerClient } from './api.js';
import { draftFrom, toNewApplication, trackedAs } from './draft.js';
import type { RawPosting } from './reader.js';

/** Session storage: a resume just written in the background, for the popup. */
export const READY_RUN_KEY = 'rg.readyRun';
/** Session storage: the right-click action that last failed, for the popup. */
export const FAILED_KEY = 'rg.failedAction';

/** The two right-click actions on selected text. */
export const MENU = {
  /** The "Resume Graph" entry the two actions sit under. */
  root: 'rg-root',
  tailor: 'rg-tailor',
  save: 'rg-save',
} as const;
export type MenuAction = typeof MENU.tailor | typeof MENU.save;

/**
 * What a failed right-click was asked to do, kept so the popup can say which
 * action failed and run it again without the page. Session storage only: it
 * is gone when the browser closes, and replaced or removed by the next click.
 */
export interface FailedAction {
  action: MenuAction;
  selectionText: string;
  pageUrl: string;
  pageTitle: string;
  raw: RawPosting | null;
  /**
   * Why it stopped: it failed, or it needs the app — no global resume to write
   * from, or no tailorings left. Absent on a record kept before 0.2.2: failed.
   */
  reason?: 'error' | 'noResume' | 'quota';
  /** The saved job, for "Continue in Resume Graph". */
  applicationId?: string;
}

export interface MenuDeps {
  client: TrackerClient;
  signedIn(): Promise<boolean>;
  /** Reads the clicked tab (the menu click grants `activeTab`). */
  readTab(): Promise<RawPosting | null>;
  openTab(url: string): void;
  /** A short mark on the toolbar icon: working, done, failed, or needs you. */
  mark(state: 'busy' | 'done' | 'failed' | 'attention' | null): void;
  /** Opens the popup, where the browser allows it, to say what is needed. */
  openPopup?(): void;
  /** A resume finished in the background: the popup opens on it next. */
  ready(runId: string): Promise<void>;
  /** Keeps the failed action for the popup's notice, or clears it (null). */
  remember(failure: FailedAction | null): Promise<void>;
  /** Waits between looks at a run an earlier click is still writing. */
  sleep(ms: number): Promise<void>;
  appUrl: string;
  extensionId: string;
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/** How long to keep looking at a resume an earlier click is still writing. */
const WAIT_MS = 10 * 60_000;
const LOOK_EVERY_MS = 8_000;

/**
 * Selected text, right-clicked: the selection is the posting the candidate
 * chose. The job is saved to the tracker (or found there). "Tailor" then writes
 * the resume IN THE BACKGROUND from the career record — no questions, one
 * tailoring from the allowance, exactly as the app's button — and the icon
 * turns to a check when it is in the library. With no career record to write
 * from, or no tailorings left, the app's own tailoring flow opens on the job
 * instead and says why. Nothing is sent until the candidate picks an item.
 */
export async function runMenuAction(
  action: MenuAction,
  selectionText: string,
  pageUrl: string,
  pageTitle: string,
  deps: MenuDeps,
): Promise<void> {
  const { client, appUrl } = deps;
  if (!(await deps.signedIn())) {
    deps.openTab(
      `${appUrl}/extension/connect?ext=${encodeURIComponent(deps.extensionId)}`,
    );
    return;
  }
  deps.mark('busy');
  await deps.remember(null);
  let read: RawPosting | null = null;
  const fail = async () => {
    await deps.remember({
      action,
      selectionText,
      pageUrl,
      pageTitle,
      raw: read,
      reason: 'error',
    });
    deps.mark('failed');
  };
  try {
    let applicationId: string | undefined;
    read = await deps.readTab();
    const raw = read ?? { url: pageUrl, pageTitle };
    /* The page's own selection keeps its line breaks; the menu's does not. */
    const posting = (raw.selection ?? selectionText)
      .trim()
      .slice(0, APPLICATION_LIMITS.postingLength);
    const draft = draftFrom(raw);

    applicationId = trackedAs(
      raw.url,
      await client.applications().catch(() => []),
    )?.id;
    if (!applicationId) {
      const firstLine = posting.split('\n')[0]?.trim().slice(0, 120) ?? '';
      const created = await client.create(
        toNewApplication({
          ...draft,
          title: draft.title || firstLine || hostOf(raw.url),
          company: draft.company || hostOf(raw.url) || firstLine,
          posting_text: posting || draft.posting_text,
          stage: 'saved',
        }),
      );
      applicationId = created.id;
    }

    if (action === MENU.save) {
      deps.mark('done');
      return;
    }

    const started = await client.tailorInBackground(applicationId);
    if (started.kind === 'noResume' || started.kind === 'quota') {
      /* Nothing was spent. The popup says why and offers the app's own
         tailoring, on this job — there the resume is uploaded or typed. */
      await deps.remember({
        action,
        selectionText,
        pageUrl,
        pageTitle,
        raw: read,
        reason: started.kind,
        applicationId,
      });
      deps.mark('attention');
      deps.openPopup?.();
      return;
    }
    if (started.kind === 'failed') {
      await fail();
      return;
    }
    let status: string = started.kind === 'ready' ? 'done' : 'writing';
    /* An earlier click is writing it: wait for that one, spend nothing. */
    for (
      const until = Date.now() + WAIT_MS;
      status !== 'done' && status !== 'failed' && Date.now() < until;
    ) {
      await deps.sleep(LOOK_EVERY_MS);
      status = await client.runStatus(started.runId).catch(() => status);
    }
    if (status === 'done') {
      await deps.ready(started.runId);
      deps.mark('done');
    } else {
      await fail();
    }
  } catch (error) {
    if (error instanceof SignedOutError) {
      deps.mark(null);
      deps.openTab(
        `${appUrl}/extension/connect?ext=${encodeURIComponent(deps.extensionId)}`,
      );
      return;
    }
    /* The icon says it; the popup says which and offers to try again. */
    await fail();
  }
}
