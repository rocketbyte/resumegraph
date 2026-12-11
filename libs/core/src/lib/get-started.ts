import { z } from 'zod';

/**
 * The Get started checklist's steps (`get-started`, #170), in the order the
 * work happens: the career profile every resume is drawn from, a resume, the
 * application it goes to, then practice for the interview. The API decides
 * them and the web draws them in this one order.
 */
export const GET_STARTED_STEPS = [
  'profile',
  'resume',
  'application',
  'assessment',
] as const;

export const GetStartedStepIdSchema = z.enum(GET_STARTED_STEPS);
export type GetStartedStepId = z.infer<typeof GetStartedStepIdSchema>;

/** One step: which, and whether the record that proves it exists. */
export const GetStartedStepSchema = z.object({
  id: GetStartedStepIdSchema,
  done: z.boolean(),
});
export type GetStartedStep = z.infer<typeof GetStartedStepSchema>;

/**
 * `GET /me/get-started`. Closed for good, or open with every step in order.
 * Ids and booleans only: nothing about the records behind them. `completed`
 * is on the one read that found the last step done and closed it, so the card
 * can say so once; every later read is plain `closed: true`.
 */
export const GetStartedViewSchema = z.discriminatedUnion('closed', [
  z.object({
    closed: z.literal(true),
    completed: z.literal(true).optional(),
  }),
  z.object({
    closed: z.literal(false),
    steps: z.array(GetStartedStepSchema).length(GET_STARTED_STEPS.length),
  }),
]);
export type GetStartedView = z.infer<typeof GetStartedViewSchema>;
