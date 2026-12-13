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
import { ResumeBuilder } from '../../components/ResumeBuilder.js';
import { m } from '../../i18n/index.js';
import { Scene, SceneCard, SceneChoice } from './Scene.js';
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
            <SceneChoice
              key={c.kind}
              name="wizard-source"
              hue={HUE[c.kind]}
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
 * Every source in the brand's one blue: the icon says which is which, and the
 * rows read as one set of answers rather than three products.
 */
const HUE: Record<SourceKind, number> = { record: 256, file: 256, built: 256 };
