import { createHash } from 'node:crypto';
import {
  EXPORT_RETENTION_DAYS,
  type CoverLetter,
  type ResumeObject,
  type ResumePresentation,
  type Watermark,
} from '@resumegraph/core';

/**
 * How long a rendered artifact survives.
 *
 * A rendered resume is derived personal data, so it expires whether or not
 * anyone asks it to. Long enough that a candidate downloading the same document
 * over a week of applications never waits for a re-render; short enough that an
 * abandoned export does not sit in a bucket indefinitely.
 */
export const EXPORT_TTL_SECONDS = EXPORT_RETENTION_DAYS * 24 * 60 * 60;

/**
 * JSON with its keys in a fixed order.
 *
 * A cache key hashes a structure, and `JSON.stringify` preserves insertion
 * order — so the same document loaded by two code paths that built their objects
 * differently would hash differently, and every export would miss. Sorting makes
 * the key a function of the VALUE, which is what it claims to be.
 */
export function stableJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(',')}}`;
}

/**
 * The key of a rendered artifact: a hash of exactly what decides its bytes.
 *
 * Exactly, in both directions. Anything MORE in here re-renders a document that
 * did not change — `updated_at` is the trap, because it moves on every save
 * including saves that changed nothing about the page. Anything LESS serves a
 * stale file for a document that did.
 *
 * The renderer version carries the bundle and the engine, so a template edit, a
 * font change and a Chromium upgrade each land here without anything else having
 * to notice them.
 */
export function exportCacheKey(input: {
  resume: ResumeObject;
  presentation?: ResumePresentation;
  /** The server's marks (#169): a clean file and a marked one are two files. */
  watermarks: readonly Watermark[];
  rendererVersion: string;
}): string {
  const p = input.presentation;
  return createHash('sha256')
    .update(
      stableJson({
        resume: input.resume,
        template_id: p?.template_id,
        edits: p?.edits,
        style: p?.style,
        formats: p?.formats,
        section_spacing: p?.section_spacing,
        language: p?.language,
        photo: p?.photo,
        watermark: p?.watermark,
        watermarks: input.watermarks,
        renderer: input.rendererVersion,
      }),
    )
    .digest('hex');
}

/**
 * The same, for a cover letter: the letter as stored, the date line it is
 * printed with, and the renderer that drew it.
 */
export function letterExportCacheKey(input: {
  letter: CoverLetter;
  date: string;
  watermarks: readonly Watermark[];
  rendererVersion: string;
}): string {
  return createHash('sha256')
    .update(
      stableJson({
        kind: 'letter',
        letter: input.letter,
        date: input.date,
        watermarks: input.watermarks,
        renderer: input.rendererVersion,
      }),
    )
    .digest('hex');
}

/**
 * Everything rendered from one run or letter.
 *
 * The owner segment is what makes the storage rules expressible — an object is
 * reachable only under the account that produced it. The subject segment is
 * what lets deleting a document delete what was rendered from it, without
 * tracking every hash it was ever rendered at. And the `exports/` prefix is
 * what the bucket's lifecycle rule expires, so retention does not depend on
 * anything running.
 */
export function exportSubjectPrefix(owner: string, subjectId: string): string {
  return `exports/${owner}/${subjectId}/`;
}

/** Where one artifact lives: under its subject, named by its content hash. */
export function exportObjectKey(
  owner: string,
  subjectId: string,
  key: string,
): string {
  return `${exportSubjectPrefix(owner, subjectId)}${key}.pdf`;
}
