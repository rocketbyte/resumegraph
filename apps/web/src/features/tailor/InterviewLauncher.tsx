import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { createTailorClient, type TailorClient } from '../../api.js';
import { useRun } from '../../hooks/useRun.js';
import { useRefreshUsage } from '../billing/BillingProvider.js';
import { InterviewDialog } from './InterviewDialog.js';

type Open = (runId: string, onDone?: () => void) => void;

const LauncherContext = createContext<Open | null>(null);

/**
 * Continues an unfinished interview over whatever page asked for it.
 *
 * Holds its own run, so the library and the saved-resume page never navigate
 * to the tailoring page to answer questions. Finishing goes to the resume, or
 * to `onDone` when the caller is already on it.
 */
export function InterviewLauncherProvider({
  client,
  children,
}: {
  client?: TailorClient;
  children: ReactNode;
}) {
  const tailorClient = useMemo(() => client ?? createTailorClient(), [client]);
  const run = useRun(tailorClient);
  const navigate = useNavigate();
  const refreshUsage = useRefreshUsage();
  const [target, setTarget] = useState<{
    id: string;
    onDone?: () => void;
  } | null>(null);

  const { resume } = run;
  const open = useCallback<Open>(
    (id, onDone) => {
      setTarget({ id, onDone });
      void resume(id);
    },
    [resume],
  );

  useEffect(() => {
    if (run.phase !== 'review' || !target) return;
    setTarget(null);
    refreshUsage();
    if (target.onDone) target.onDone();
    else navigate(`/resumes/${target.id}`);
  }, [run.phase, target, navigate, refreshUsage]);

  return (
    <LauncherContext.Provider value={open}>
      {children}
      <InterviewDialog
        run={run}
        open={target !== null}
        onClose={() => setTarget(null)}
      />
    </LauncherContext.Provider>
  );
}

/**
 * Props for a link that continues an interview.
 *
 * It stays a real link to `/resumes/:id/interview`, so a new tab or a copied
 * address still works; a plain click opens the dialog in place instead.
 */
export function useInterviewLink() {
  const open = useContext(LauncherContext);
  return useCallback(
    (runId: string, onDone?: () => void) => ({
      to: `/resumes/${runId}/interview`,
      onClick: (e: MouseEvent) => {
        if (!open) return;
        if (
          e.button !== 0 ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey
        ) {
          return;
        }
        e.preventDefault();
        open(runId, onDone);
      },
    }),
    [open],
  );
}
