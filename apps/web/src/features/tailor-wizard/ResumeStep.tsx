import type { ReactNode } from 'react';
import { AnimatePresence, m as motion } from 'motion/react';
import {
  IconCheck,
  IconFileUpload,
  IconPencil,
  IconUserCircle,
  type Icon as TablerIcon,
} from '@tabler/icons-react';
import type { ResumeObject } from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import { Dropzone } from '@/components/Dropzone';
import { cn } from '@/lib/utils';
import { ResumeBuilder } from '../../components/ResumeBuilder.js';
import { m } from '../../i18n/index.js';
import { Scene, SceneCard } from './Scene.js';
import { SETTLE } from './motion.js';
import { sourceReady, type Source, type SourceKind } from './source.js';

/**
 * Where the experience comes from: the career record when there is one, a
 * document, or a resume typed in here (#152). One grouped list, one check on
 * the chosen row; what the choice needs opens beneath it.
 */
export function ResumeStep({
  source,
  onSource,
  hasRecord,
  allowCreate,
  onNext,
}: {
  source: Source;
  onSource(next: Source): void;
  hasRecord: boolean;
  allowCreate: boolean;
  onNext(): void;
}) {
  const choose = (kind: SourceKind) => onSource({ ...source, kind });
  const choices: {
    kind: SourceKind;
    icon: TablerIcon;
    title: string;
    hint: string;
  }[] = [
    ...(hasRecord
      ? [
          {
            kind: 'record' as const,
            icon: IconUserCircle,
            title: m.wiz_src_record(),
            hint: m.wiz_src_record_hint(),
          },
        ]
      : []),
    {
      kind: 'file',
      icon: IconFileUpload,
      title: m.wiz_src_upload(),
      hint: m.wiz_src_upload_hint(),
    },
    ...(allowCreate
      ? [
          {
            kind: 'built' as const,
            icon: IconPencil,
            title: m.wiz_src_type(),
            hint: m.wiz_src_type_hint(),
          },
        ]
      : []),
  ];

  return (
    <Scene
      title={m.wiz_resume_title()}
      lede={m.wiz_resume_lede()}
      actions={
        <Button
          size="lg"
          className="h-13 w-full text-base"
          disabled={!sourceReady(source, hasRecord)}
          onClick={onNext}
        >
          {m.wiz_continue()}
        </Button>
      }
    >
      {choices.length > 1 && (
        <SceneCard
          role="radiogroup"
          aria-label={m.wiz_resume_title()}
          className="divide-y"
        >
          {choices.map((c) => (
            <Choice
              key={c.kind}
              icon={c.icon}
              title={c.title}
              hint={c.hint}
              selected={source.kind === c.kind}
              onSelect={() => choose(c.kind)}
            />
          ))}
        </SceneCard>
      )}

      <AnimatePresence mode="popLayout" initial={false}>
        {source.kind === 'file' && (
          <motion.div
            key="file"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={SETTLE}
          >
            <Dropzone
              label={m.intake_upload_resume()}
              accept=".pdf,.txt,text/plain,application/pdf"
              hasFile={source.file !== null}
              onFile={(file) => onSource({ ...source, file })}
            >
              <span
                className="mb-1 inline-flex size-12 items-center justify-center rounded-full bg-(--color-accent-weak) text-(--color-accent)"
                aria-hidden="true"
              >
                {source.file ? (
                  <IconCheck size={24} />
                ) : (
                  <IconFileUpload size={24} />
                )}
              </span>
              {source.file ? (
                <strong>{source.file.name}</strong>
              ) : (
                <>
                  <strong>{m.intake_upload_your_resume()}</strong>
                  <span className="text-sm text-(--color-text-muted)">
                    {m.intake_upload_hint()}
                  </span>
                </>
              )}
            </Dropzone>
          </motion.div>
        )}
        {source.kind === 'built' && (
          <motion.div
            key="built"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={SETTLE}
            className="rounded-lg border bg-card p-5"
          >
            <ResumeBuilder
              initial={source.built}
              onDone={(built: ResumeObject) => onSource({ ...source, built })}
              onCancel={() =>
                onSource({ ...source, kind: hasRecord ? 'record' : 'file' })
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
    </Scene>
  );
}

function Choice({
  icon: Icon,
  title,
  hint,
  selected,
  onSelect,
}: {
  icon: TablerIcon;
  title: string;
  hint: ReactNode;
  selected: boolean;
  onSelect(): void;
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-4 px-5 py-4 transition-colors duration-(--dur-fast) hover:bg-(--color-surface-2) has-focus-visible:bg-(--color-surface-2) has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-(--color-focus-ring)',
        selected &&
          'bg-(--color-accent-surface) hover:bg-(--color-accent-surface)',
      )}
    >
      <input
        type="radio"
        name="wizard-source"
        className="sr-only"
        checked={selected}
        onChange={onSelect}
      />
      <span
        aria-hidden="true"
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-lg bg-(--color-surface-2) text-(--color-text-muted)',
          selected && 'bg-card text-(--color-accent)',
        )}
      >
        <Icon size={20} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-(--color-text-muted)">{hint}</span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'grid size-5.5 shrink-0 place-items-center rounded-full border-2 border-(--color-border-strong)',
          selected &&
            'border-(--color-accent) bg-(--color-accent) text-(--color-on-accent)',
        )}
      >
        {selected && <IconCheck size={13} stroke={3} />}
      </span>
    </label>
  );
}
