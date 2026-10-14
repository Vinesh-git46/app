import { z } from 'zod';

/**
 * Zod schema for BlueprintQuestions validation
 */
export const BlueprintQuestionsSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  questionDescription: z.string().optional(),
  questionID: z.string().optional(),
});

/**
 * Schema for creating a new BlueprintQuestions (omits system-generated ID)
 */
export const CreateBlueprintQuestionsSchema = BlueprintQuestionsSchema.omit({ id: true });

/**
 * Schema for updating an existing BlueprintQuestions
 */
export const UpdateBlueprintQuestionsSchema = BlueprintQuestionsSchema;

export type BlueprintQuestionsInput = z.infer<typeof BlueprintQuestionsSchema>;
export type CreateBlueprintQuestionsInput = z.infer<typeof CreateBlueprintQuestionsSchema>;
export type UpdateBlueprintQuestionsInput = z.infer<typeof UpdateBlueprintQuestionsSchema>;