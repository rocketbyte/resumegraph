import { z } from 'zod';

/** What kind of round an interview is (#126); shared with the activity log. */
export const InterviewKindSchema = z.enum([
  'recruiter_call',
  'phone_screen',
  'technical',
  'behavioral',
  'case_study',
  'take_home',
  'panel',
  'onsite',
  'final',
  'other',
]);
export type InterviewKind = z.infer<typeof InterviewKindSchema>;
