import type { ReactNode } from 'react';
import { AnimatePresence, m as motion } from 'motion/react';
import {
  IconArrowRight,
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
import { Scene } from './Scene.js';
import { SETTLE } from './motion.js';
import { sourceReady, type Source, type SourceKind } from './source.js';

/**
 * Where the experience comes from: the career record when there is one, a
 * document, or a résumé typed in here. One large choice each, so the decision
 * reads as one decision; the chosen one opens beneath it.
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
      hint: m.intake_upload_hint(),
    },
    ...(allowCreate
      ? [
          {
            kind: 'built' as const,
            icon: IconPencil,
            title: m.wiz_src_type(),
            hint: m.intake_create_hint(),
          },
        ]
      : []),
  ];

  return (
    <Scene
      title={m.wiz_resume_title()}
      lede={m.wiz_resume_lede()}
      actions={
        <>
          <span />
          <Button
            size="lg"
            disabled={!sourceReady(source, hasRecord)}
            onClick={onNext}
          >
            {m.wiz_next()}
            <IconArrowRight />
          </Button>
        </>
      }
    >
      {choices.length > 1 && (
        <div
          role="radiogroup"
          aria-label={m.wiz_resume_title()}
          className={cn(
            'grid gap-3',
            choices.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
          )}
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
        </div>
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
        'group relative flex cursor-pointer flex-col gap-3 rounded-lg border bg-card p-4 transition-[border-color,background,translate] duration-(--dur-fast) ease-(--ease-out) hover:-translate-y-0.5 hover:border-(--color-border-hover) has-focus-visible:ring-3 has-focus-visible:ring-ring/50 motion-reduce:hover:translate-y-0',
        selected &&
          'border-primary bg-(--color-accent-weak) hover:border-primary',
      )}
    >
      <input
        type="radio"
        name="wizard-source"
        className="sr-only"
        checked={selected}
        onChange={onSelect}
      />
      <span className="flex items-center justify-between">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-10 items-center justify-center rounded-md bg-(--color-surface-2) text-(--color-text-muted) transition-colors',
            selected && 'bg-primary text-primary-foreground',
          )}
        >
          <Icon size={20} />
        </span>
        <span
          aria-hidden="true"
          className={cn(
            'flex size-5 items-center justify-center rounded-full border-2 border-(--color-border-strong) transition-colors',
            selected && 'border-primary bg-primary text-primary-foreground',
          )}
        >
          {selected && <IconCheck size={12} stroke={3} />}
        </span>
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-(--color-text-muted)">{hint}</span>
      </span>
    </label>
  );
}
