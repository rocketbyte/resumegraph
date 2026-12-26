import {
  ResumeObjectSchema,
  bulletRef,
  entryRef,
  roleKey,
  roleOptions,
  type AnswerAttribution,
  type GapReport,
  type JobSpec,
  type LanguageCode,
  type MergePlan,
  type ResumeObject,
} from '@resumegraph/core';
import type { WriterAnswer } from '@resumegraph/agents';
import { resumeDocument, type Layout } from './document.js';

type Evidence = GapReport['matches'][number]['evidence'];
type Role = ResumeObject['experience'][number];

/** A role as a case states it; `tech` and `location` only where it matters. */
export type RoleInput = Omit<Role, 'tech'> & { tech?: string[] };

/** A role of the second document, and what the merge should decide about it. */
interface IncomingRole extends RoleInput {
  /** The record's role this one is, by index; `null` when it is a new one. */
  same_as: number | null;
  /** This role's bullet index → the record's `[role, bullet]` saying the same. */
  duplicates?: Record<number, [role: number, bullet: number]>;
}

interface CaseInput {
  id: string;
  /** What this case is here to exercise. */
  covers: string;
  layout: Layout;
  resume: Omit<Partial<ResumeObject>, 'experience'> & {
    name: string;
    summary: string;
    experience: RoleInput[];
  };
  posting: string;
  /** What a careful recruiter reads out of the posting. */
  job: Omit<JobSpec, 'requirements'> & {
    requirements: (JobSpec['requirements'][number] & {
      /** What the resume proves about it, labelled by hand. */
      evidence: Evidence;
    })[];
  };
  answers: {
    requirement_id: string;
    question: string;
    answer: string;
    /** Indexes into the resume's roles, or a place outside them. */
    where: number[] | Exclude<AnswerAttribution['kind'], 'roles'>;
  }[];
  translate_to: LanguageCode;
  /** Names and technologies in the resume that no translation may change. */
  keep: string[];
  incoming: IncomingRole[];
}

/** One made-up person, a posting, and everything the seven steps should make of them. */
export interface BenchmarkCase {
  id: string;
  covers: string;
  /** The resume as its structure, which is also what the structurer should return. */
  resume: ResumeObject;
  /** The same resume as the document a candidate uploads. */
  resume_text: string;
  posting: string;
  job: JobSpec;
  /** The labelled audit, in the shape the writer receives. */
  gap: GapReport;
  answers: WriterAnswer[];
  translate_to: LanguageCode;
  keep: string[];
  incoming: ResumeObject;
  merge_plan: MergePlan;
}

export function benchmarkCase(input: CaseInput): BenchmarkCase {
  const resume = ResumeObjectSchema.parse({
    contact: {},
    ...input.resume,
  });
  const roles = roleOptions(resume);
  const requirements = input.job.requirements.map(
    ({ evidence: _evidence, ...requirement }) => requirement,
  );
  const questions = new Map(
    input.answers.map((a) => [a.requirement_id, a.question]),
  );

  return {
    id: input.id,
    covers: input.covers,
    resume,
    resume_text: resumeDocument(resume, input.layout),
    posting: input.posting,
    job: { ...input.job, requirements },
    gap: {
      match_score: 60,
      verdict: '',
      matches: input.job.requirements.map(({ id, text, evidence }) => ({
        requirement_id: id,
        evidence,
        resume_proof: '',
        question:
          evidence === 'strong'
            ? ''
            : (questions.get(id) ??
              `Where have you done this, and what changed: ${text}`),
      })),
      roles: resume.experience.map(({ company, title, start, end }) => ({
        company,
        title,
        start,
        end,
      })),
    },
    answers: input.answers.map(({ where, ...answer }) => {
      if (!Array.isArray(where)) {
        return { ...answer, attribution: { kind: where } };
      }
      const keys = where.map((i) => roleKey(resume.experience[i]));
      return {
        ...answer,
        attribution: { kind: 'roles', role_keys: keys },
        roles: roles.filter((r) => keys.includes(r.role_key)),
      };
    }),
    translate_to: input.translate_to,
    keep: input.keep,
    incoming: ResumeObjectSchema.parse({
      name: resume.name,
      contact: resume.contact,
      summary: '',
      experience: input.incoming.map(
        ({ same_as: _same, duplicates: _duplicates, ...role }) => role,
      ),
    }),
    merge_plan: {
      entries: input.incoming.map(({ same_as }, i) => ({
        incoming: entryRef(i),
        ...(same_as !== null && { same_as: entryRef(same_as) }),
      })),
      bullets: input.incoming.flatMap(({ duplicates = {} }, i) =>
        Object.entries(duplicates).map(([b, [role, bullet]]) => ({
          incoming: bulletRef(i, Number(b)),
          duplicate_of: bulletRef(role, bullet),
        })),
      ),
    },
  };
}
