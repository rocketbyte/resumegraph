import { Hono } from 'hono';
import { createHash } from 'node:crypto';
import {
  asRunDocument,
  currentLineage,
  DEFAULT_TEMPLATE_ID,
  hasTemplateCatalog,
  languageStates,
  reusableTranslations,
  shownResume,
  SwitchLanguageRequestSchema,
  textsToTranslate,
  translatableNotes,
  translatableText,
  withPresentIn,
  withTranslatedNotes,
  withTranslations,
  type LanguageCode,
  type ResumeLanguages,
  type ResumeNotes,
  type ResumeObject,
  type ResumePresentation,
  type ResumeVersion,
  type RunRecord,
} from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';
import { stableJson } from '../export/cache.js';
import { modelBusyResponse } from './model-busy.js';

/** What a resume says, as a hash: equal content, equal hash, whatever built it. */
function contentHash(resume: ResumeObject): string {
  return createHash('sha256').update(stableJson(resume)).digest('hex');
}

/** The main resume as its owner sees it, and the hash of exactly that. */
function mainOf(run: RunRecord & { result: NonNullable<RunRecord['result']> }) {
  const shown = shownResume(run.result, run.presentation);
  return { shown, hash: contentHash(shown) };
}

/**
 * Translating a resume (`resume-translation`, #100).
 *
 * The run's `result` + `presentation` stay THE resume — preview, editor and
 * export read nothing else — and every language it has been in is kept as a
 * version beside it. Switching language makes the chosen version the main
 * resume; switching back to one that still translates the current content
 * costs no model call and no allowance.
 */
export function translationRoutes(deps: RunsDeps): Hono {
  const r = new Hono();
  const versions = deps.resumeVersionStore;

  async function statesFor(
    run: RunRecord & { result: NonNullable<RunRecord['result']> },
    owner: string,
  ): Promise<ResumeLanguages> {
    const { hash } = mainOf(run);
    const stored = await versions.list(run.run_id, owner);
    const current = run.content_language ?? null;
    const lineage = currentLineage(
      hash,
      stored.find((v) => v.language === current),
    );
    const states = languageStates(current, lineage, stored);
    // The main is in its language whether or not a version was saved yet.
    if (current && !states.versions.some((v) => v.language === current)) {
      states.versions.unshift({ language: current, state: 'current' });
    }
    return states;
  }

  /* GET /runs/:id/languages — each language's standing, for the menu. */
  r.get('/runs/:id/languages', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run?.result) return c.json({ error: 'not_found' }, 404);
    return c.json(await statesFor({ ...run, result: run.result }, owner));
  });

  /*
   * POST /runs/:id/language — make the resume in this language the main one.
   *
   * Free when a version of the current content exists. Otherwise one
   * `translation` is reserved before the model call and refunded if it fails,
   * and only text neither version already holds a translation of is sent.
   */
  r.post('/runs/:id/language', async (c) => {
    const owner = await deps.owner(c);
    const parsed = SwitchLanguageRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }
    const stored = await deps.runStore.get(c.req.param('id'), owner);
    if (!stored?.result) return c.json({ error: 'not_found' }, 404);
    const run = { ...stored, result: stored.result };
    const target = parsed.data.language;
    const current = run.content_language;
    if (current === target) return c.json(await statesFor(run, owner));

    const { shown, hash } = mainOf(run);
    const leaving = current
      ? await versions.get(run.run_id, owner, current)
      : null;
    const lineage = currentLineage(hash, leaving);
    const existing = await versions.get(run.run_id, owner, target);
    const now = new Date().toISOString();
    const shownNotes: ResumeNotes = {
      changes: run.result.changes,
      still_missing: run.result.still_missing,
    };
    const noteFields = translatableNotes(shownNotes);

    let translated: ResumeObject;
    let notes: ResumeNotes;
    let memory: ResumeVersion['memory'];
    let source: LanguageCode | undefined = current;

    if (
      existing &&
      existing.lineage === lineage &&
      (existing.notes || noteFields.length === 0)
    ) {
      // Saved for this very content: nothing to pay for.
      translated = withPresentIn(existing.resume, target);
      notes = existing.notes ?? shownNotes;
      memory = existing.memory;
    } else {
      /*
       * A version saved before its notes were translated reaches here too: its
       * memory still holds the resume, so only the notes are sent.
       */
      const fields = translatableText(shown, {
        defaultHeadings: !hasTemplateCatalog(target),
      });
      const known = current
        ? reusableTranslations(
            current,
            target,
            existing?.memory,
            leaving?.memory,
          )
        : new Map<string, string>();
      const pending = textsToTranslate([...fields, ...noteFields], known);

      if (pending.length > 0) {
        const reservation = await deps.meter.reserve(owner, 'translation');
        if (!reservation) {
          return c.json(
            { error: 'quota_exceeded', allowance: 'translations' },
            402,
          );
        }
        try {
          const out = await deps.translator({
            texts: pending,
            target,
            ...(current && { source: current }),
          });
          logUsage(run.run_id, out.usage);
          pending.forEach((text, i) =>
            known.set(text, out.translations[i] ?? text),
          );
          source = current ?? out.sourceLanguage;
        } catch (err) {
          await deps.meter.release(reservation).catch(
            (error: unknown) =>
              void deps.reportFailure(error, {
                process: 'meter.release',
                subjectId: run.run_id,
                ownerId: owner,
              }),
          );
          const reference = await deps.reportFailure(err, {
            process: 'run.translate',
            subjectId: run.run_id,
            ownerId: owner,
            retry: 'resend',
          });
          return (
            modelBusyResponse(c, err, reference ? { reference } : {}) ??
            c.json(
              { error: 'translate_failed', ...(reference && { reference }) },
              502,
            )
          );
        }
      }

      translated = withPresentIn(
        withTranslations(
          shown,
          new Map(fields.map((f) => [f.path, known.get(f.text) ?? f.text])),
        ),
        target,
      );
      notes = withTranslatedNotes(
        shownNotes,
        new Map(noteFields.map((f) => [f.path, known.get(f.text) ?? f.text])),
      );
      /*
       * The pairs this version was made from, and nothing older: memory is one
       * resume's worth per version, however many times it is regenerated.
       */
      memory = source
        ? {
            from: source,
            pairs: [
              ...new Map(
                [...fields, ...noteFields].map((f) => [
                  f.text,
                  known.get(f.text) ?? f.text,
                ]),
              ),
            ].map(([text, target]) => ({ source: text, target })),
          }
        : undefined;
    }

    /*
     * The target as it will be stored and shown: the translated resume in the
     * run's own shape. Template, style, formats and spacing stay; the edits are
     * replaced, because the translated resume already holds everything they
     * did. The template prints its labels in the language where it has them,
     * and the headings were translated otherwise.
     */
    const document = asRunDocument(translated, { ...run.result, ...notes });
    const presentation: ResumePresentation = {
      ...(run.presentation ?? { template_id: DEFAULT_TEMPLATE_ID }),
      edits: document.edits,
      language: hasTemplateCatalog(target)
        ? (target as ResumePresentation['language'])
        : 'en',
      updated_at: now,
    };
    // Hashed as the main will SHOW it, so the next switch sees it unchanged.
    const main = mainOf({ ...run, result: document.result, presentation });

    /*
     * Versions FIRST, the main resume last. A failure part-way then leaves the
     * resume as it was, with at most a version saved early — never a switched
     * resume whose own version was lost, which is what makes the others read as
     * outdated and a switch back cost a second translation.
     */
    const from = current ?? source;
    if (
      from &&
      from !== target &&
      (leaving?.content_hash !== hash || !leaving.notes)
    ) {
      // The version being left, so coming back to it is free.
      await versions.put({
        run_id: run.run_id,
        owner_id: owner,
        language: from,
        resume: shown,
        content_hash: hash,
        lineage,
        ...(leaving?.memory && { memory: leaving.memory }),
        notes: shownNotes,
        updated_at: now,
      });
    }
    await versions.put({
      run_id: run.run_id,
      owner_id: owner,
      language: target,
      resume: main.shown,
      content_hash: main.hash,
      lineage,
      ...(memory && { memory }),
      notes,
      updated_at: now,
    });
    const next = await deps.runStore.update(run.run_id, owner, {
      result: document.result,
      presentation,
      content_language: target,
    });

    return c.json(await statesFor({ ...next, result: document.result }, owner));
  });

  return r;
}

/** Token counts per translation, the cost signal every model call leaves. */
function logUsage(
  runId: string,
  usage: { inputTokens: number; outputTokens: number },
): void {
  console.info('[usage]', {
    run_id: runId,
    node: 'resume_translator',
    input_tokens: usage.inputTokens,
    output_tokens: usage.outputTokens,
  });
}
