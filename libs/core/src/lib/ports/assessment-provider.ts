import type { AssessmentGrading, AssessmentPaper } from '../assessment.js';

/** A topic the provider is still writing: wait, then ask again with the job. */
export interface PendingAssessment {
  status: 'pending';
  /** The provider's job, handed back on the next `prepare` so a failed job is noticed. */
  job_id: string;
  retry_after_s: number;
}

/**
 * Where assessment questions come from and where answers are graded
 * (`skills-assessments-core`, #146). One adapter: Synapset.
 *
 * The port receives a topic name and answers, and nothing else: no resume
 * text, no account id. Questions arrive without their answers; the answers
 * and explanations exist only in a grading.
 *
 * Every method may throw `AssessmentsNotConfiguredError` (no provider is
 * configured) or `AssessmentServiceError` (down, at capacity, or refusing our
 * key).
 */
export interface AssessmentProvider {
  /**
   * The topic's paper when it is ready, or the job to wait on while the
   * provider writes it. Pass the job back to learn how it ended.
   * @throws AssessmentTopicRejectedError when the provider refuses the topic.
   */
  prepare(
    topic: string,
    job_id?: string,
  ): Promise<{ status: 'ready'; paper: AssessmentPaper } | PendingAssessment>;
  /**
   * A paper by id, as `prepare` served it.
   * @throws AssessmentExpiredError when it no longer exists.
   */
  paper(assessment_id: string): Promise<AssessmentPaper>;
  /**
   * Grades single-choice answers, one per question in order (`null` for
   * none), and reveals the answers.
   * @throws AssessmentExpiredError when the paper no longer exists.
   */
  grade(
    assessment_id: string,
    answers: readonly (number | null)[],
  ): Promise<AssessmentGrading>;
}
