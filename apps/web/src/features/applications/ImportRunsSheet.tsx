import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import {
  PIPELINE_STAGES,
  type ImportRunsResult,
  type PipelineStage,
  type RunSummary,
} from '@resumegraph/core';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useIsMobile } from '@/hooks/use-mobile';
import type { ApplicationClient } from '../../api.js';
import { documentDate, titleOf } from '../../documentTitle.js';
import { m } from '../../i18n/index.js';
import { ChoiceSelect } from './ApplicationDrawer.js';
import { stageLabel } from './labels.js';
import type { LibraryState } from './useLibrary.js';

/** A finished, tailored resume in the library that no application holds. */
export function untrackedRuns(
  runs: readonly RunSummary[],
  tracked: ReadonlySet<string>,
): RunSummary[] {
  return runs.filter(
    (r) =>
      r.status === 'done' &&
      r.origin !== 'scratch' &&
      !r.archived_at &&
      !tracked.has(r.run_id),
  );
}

export interface ImportRunsSheetProps {
  open: boolean;
  client: ApplicationClient;
  state: LibraryState;
  /** Resume ids already held by an application. */
  tracked: ReadonlySet<string>;
  /** One resume to start with alone (a posting that named no company). */
  only?: string;
  onClose: () => void;
  onImported: (result: ImportRunsResult) => void;
}

/**
 * Bring tailored resumes onto the board at once: every one starts selected,
 * one stage for all, and a company asked for only where the posting named none.
 */
export function ImportRunsSheet({
  open,
  client,
  state,
  tracked,
  only,
  onClose,
  onImported,
}: ImportRunsSheetProps) {
  const narrow = useIsMobile();
  const formId = useId();
  const runs = useMemo(() => {
    const all =
      state.status === 'ready' ? untrackedRuns(state.runs, tracked) : [];
    return only ? all.filter((r) => r.run_id === only) : all;
  }, [state, tracked, only]);

  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [stage, setStage] = useState<PipelineStage>('applied');
  /* Run ids whose posting named no company, with what the candidate typed. */
  const [companies, setCompanies] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(false);

  const ids = runs.map((r) => r.run_id).join(',');
  useEffect(() => {
    if (!open) return;
    setSelected(new Set(ids ? ids.split(',') : []));
    setCompanies(only ? { [only]: '' } : {});
    setFailure(false);
  }, [open, ids, only]);

  const toggle = (id: string, on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const chosen = runs.filter((r) => selected.has(r.run_id));
  const missingCompany = chosen.some(
    (r) => r.run_id in companies && !companies[r.run_id]?.trim(),
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (chosen.length === 0 || missingCompany) return;
    setBusy(true);
    setFailure(false);
    try {
      const result = await client.importRuns({
        stage,
        runs: chosen.slice(0, 50).map((r) => {
          const company = companies[r.run_id]?.trim();
          return { run_id: r.run_id, ...(company && { company }) };
        }),
      });
      onImported(result);
      const asking = result.skipped.filter((s) => s.reason === 'no_company');
      if (asking.length > 0) {
        setCompanies((current) => ({
          ...Object.fromEntries(asking.map((s) => [s.run_id, ''])),
          ...current,
        }));
        setSelected(new Set(asking.map((s) => s.run_id)));
      } else {
        onClose();
      }
    } catch {
      setFailure(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
    >
      <SheetContent
        side={narrow ? 'bottom' : 'right'}
        closeLabel={m.common_close()}
        className="gap-0 p-0 data-[side=bottom]:max-h-[92dvh] data-[side=right]:w-full data-[side=right]:sm:max-w-md"
      >
        <SheetHeader className="border-b p-5 pr-12">
          <SheetTitle className="font-heading text-lg">
            {m.track_import_title()}
          </SheetTitle>
          <SheetDescription>{m.track_import_lede()}</SheetDescription>
        </SheetHeader>

        <form
          id={formId}
          noValidate
          onSubmit={submit}
          className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5"
        >
          {failure && (
            <Alert variant="destructive">
              <AlertDescription>{m.track_action_failed()}</AlertDescription>
            </Alert>
          )}
          {state.status !== 'ready' ? (
            <div className="grid gap-2" aria-busy="true">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : runs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {m.track_import_none()}
            </p>
          ) : (
            <>
              <Field>
                <FieldLabel htmlFor={`${formId}-stage`}>
                  {m.track_import_stage()}
                </FieldLabel>
                <ChoiceSelect
                  id={`${formId}-stage`}
                  value={stage}
                  options={PIPELINE_STAGES}
                  label={stageLabel}
                  onChange={(v) => setStage((v || 'applied') as PipelineStage)}
                />
              </Field>
              <ul className="grid gap-2">
                {runs.map((run) => {
                  const asking = run.run_id in companies;
                  const checkboxId = `${formId}-${run.run_id}`;
                  return (
                    <li
                      key={run.run_id}
                      className="grid gap-2 rounded-xl border p-3"
                    >
                      <div className="flex items-center gap-3">
                        <Checkbox
                          id={checkboxId}
                          checked={selected.has(run.run_id)}
                          onCheckedChange={(on) => toggle(run.run_id, on)}
                        />
                        <label
                          htmlFor={checkboxId}
                          className="grid min-w-0 flex-1 cursor-pointer gap-0.5"
                        >
                          <span className="truncate text-sm font-medium">
                            {titleOf(run)}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {documentDate(run.created_at)}
                          </span>
                        </label>
                      </div>
                      {asking && selected.has(run.run_id) && (
                        <Input
                          value={companies[run.run_id] ?? ''}
                          maxLength={200}
                          aria-label={m.track_import_company({
                            title: titleOf(run),
                          })}
                          placeholder={m.track_import_company_placeholder()}
                          onChange={(e) =>
                            setCompanies((current) => ({
                              ...current,
                              [run.run_id]: e.target.value,
                            }))
                          }
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </form>

        <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {m.track_cancel()}
          </Button>
          {runs.length > 0 && (
            <Button
              type="submit"
              form={formId}
              disabled={busy || chosen.length === 0 || missingCompany}
            >
              {m.track_import_submit({ count: chosen.length })}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
