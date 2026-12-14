import { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { RunSummary } from '@resumegraph/core';
import { createResumeClient, type ResumeClient } from '../api/resumes.js';
import { m } from '../i18n/index.js';

/** How often the app looks again while a background resume is being written. */
const POLL_MS = 6_000;
/** A resume settled longer ago than this is old news, not a notice. */
const NEWS_MS = 24 * 60 * 60_000;
/** One still "writing" after this never settled; the run's page says so. */
const STUCK_MS = 15 * 60_000;
const SEEN_KEY = 'rg.background-resumes.announced';

const inFlight = (r: RunSummary) =>
  r.status === 'analyzing' || r.status === 'writing';

function announced(): Set<string> {
  try {
    return new Set(
      JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as string[],
    );
  } catch {
    return new Set();
  }
}
function remember(ids: Set<string>) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...ids].slice(-50)));
  } catch {
    /* Private mode: a notice may repeat on the next visit, nothing worse. */
  }
}

/**
 * Resumes written in the background — the browser extension's one click
 * (#171) — told to their owner wherever they are in the app: one quiet notice
 * while it is being written, then that it is ready (or why it is not), each
 * with a way to open it.
 *
 * Costs one listing on arrival and when the window comes back into focus (the
 * candidate returning from a job site); it looks again every few seconds only
 * while such a resume is in flight. A settled one is announced once.
 */
export function BackgroundResumes(props: {
  client?: Pick<ResumeClient, 'listRuns'>;
  pollMs?: number;
}) {
  const client = useMemo(
    () => props.client ?? createResumeClient(),
    [props.client],
  );
  const navigate = useNavigate();
  const pollMs = props.pollMs ?? POLL_MS;
  /* Runs shown as in flight in this tab, so their notice is replaced in place. */
  const showing = useRef(new Set<string>());

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const label = (r: RunSummary) =>
      r.job_label ?? r.target_role ?? m.background_resume_this_job();
    const open = (r: RunSummary) => ({
      label: m.background_resume_open(),
      onClick: () => navigate(`/resumes/${encodeURIComponent(r.run_id)}`),
    });

    async function look() {
      if (!alive) return;
      let runs: RunSummary[];
      try {
        runs = await client.listRuns();
      } catch {
        return; // Quietly: the next focus or tick tries again.
      }
      if (!alive) return;
      const now = Date.now();
      const seen = announced();
      let changed = false;
      let pending = false;

      for (const r of runs) {
        if (!r.unattended) continue;
        const age = now - Date.parse(r.created_at);
        const id = `background-resume-${r.run_id}`;
        if (inFlight(r) && age < STUCK_MS) {
          pending = true;
          showing.current.add(r.run_id);
          toast.loading(m.background_resume_writing({ job: label(r) }), {
            id,
            description: m.background_resume_writing_detail(),
            duration: Infinity,
          });
          continue;
        }
        if (seen.has(r.run_id) || age > NEWS_MS) {
          if (showing.current.delete(r.run_id)) toast.dismiss(id);
          continue;
        }
        /* Still "writing" long after any resume takes: it stopped without
           saying so. Told like a failure, once, so nothing is left unsaid. */
        const stalled = inFlight(r);
        if (r.status === 'done') {
          toast.success(m.background_resume_ready({ job: label(r) }), {
            id,
            description: m.background_resume_ready_detail(),
            duration: 12_000,
            action: open(r),
          });
        } else if (r.status === 'failed' || stalled) {
          toast.error(m.background_resume_failed({ job: label(r) }), {
            id,
            description: m.background_resume_failed_detail(),
            duration: 15_000,
            action: open(r),
          });
        }
        showing.current.delete(r.run_id);
        seen.add(r.run_id);
        changed = true;
      }
      if (changed) remember(seen);
      if (pending && alive) timer = setTimeout(() => void look(), pollMs);
    }

    const onFocus = () => {
      clearTimeout(timer);
      void look();
    };
    void look();
    window.addEventListener('focus', onFocus);
    return () => {
      alive = false;
      clearTimeout(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [client, navigate, pollMs]);

  return null;
}
