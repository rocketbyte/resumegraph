import type { CSSProperties, ReactNode } from 'react';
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
          className="h-11 w-full text-sm"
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
              kind={c.kind}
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

/**
 * Each source has its own hue from one cool family — blue, teal, indigo — so
 * the rows read as a set rather than three unrelated colours. A tile is a soft
 * tint at rest and fills with its hue when chosen.
 */
const HUE: Record<SourceKind, number> = { record: 256, file: 205, built: 285 };

const TILE =
  'grid size-10 shrink-0 place-items-center rounded-xl transition-[background,color,box-shadow] duration-(--dur-fast) ' +
  'bg-[linear-gradient(145deg,oklch(0.975_0.018_var(--h)),oklch(0.93_0.045_var(--h)))] text-[oklch(0.45_0.12_var(--h))] shadow-[inset_0_0_0_1px_oklch(0.6_0.1_var(--h)/0.16)] ' +
  'dark:bg-[linear-gradient(145deg,oklch(0.34_0.06_var(--h)),oklch(0.28_0.05_var(--h)))] dark:text-[oklch(0.85_0.09_var(--h))] dark:shadow-[inset_0_0_0_1px_oklch(0.7_0.1_var(--h)/0.22)]';

const TILE_ON =
  'bg-[linear-gradient(145deg,oklch(0.58_0.13_var(--h)),oklch(0.46_0.13_var(--h)))] text-white shadow-[0_4px_12px_-4px_oklch(0.48_0.13_var(--h)/0.55)] ' +
  'dark:bg-[linear-gradient(145deg,oklch(0.66_0.12_var(--h)),oklch(0.54_0.12_var(--h)))] dark:text-white dark:shadow-none';

function Choice({
  kind,
  icon: Icon,
  title,
  hint,
  selected,
  onSelect,
}: {
  kind: SourceKind;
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
        className={cn(TILE, selected && TILE_ON)}
        style={{ '--h': HUE[kind] } as CSSProperties}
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
