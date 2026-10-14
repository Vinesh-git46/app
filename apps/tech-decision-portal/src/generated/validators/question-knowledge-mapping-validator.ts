import { z } from 'zod';

/**
 * Zod schema for QuestionKnowledgeMapping validation
 */
export const QuestionKnowledgeMappingSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  knowledge1: z.object({ id: z.string().uuid(), title: z.string() }).optional(),
  knowledge2: z.object({ id: z.string().uuid(), title: z.string() }).optional(),
  knowledge3: z.object({ id: z.string().uuid(), title: z.string() }).optional(),
  knowledge4: z.object({ id: z.string().uuid(), title: z.string() }).optional(),
  knowledge5: z.object({ id: z.string().uuid(), title: z.string() }).optional(),
  knowledgeMapping: z.string().optional(),
  questionID: z.string().optional(),
  questionText: z.string().optional(),
});

/**
 * Schema for creating a new QuestionKnowledgeMapping (omits system-generated ID)
 */
export const CreateQuestionKnowledgeMappingSchema = QuestionKnowledgeMappingSchema.omit({ id: true });

/**
 * Schema for updating an existing QuestionKnowledgeMapping
 */
export const UpdateQuestionKnowledgeMappingSchema = QuestionKnowledgeMappingSchema;

export type QuestionKnowledgeMappingInput = z.infer<typeof QuestionKnowledgeMappingSchema>;
export type CreateQuestionKnowledgeMappingInput = z.infer<typeof CreateQuestionKnowledgeMappingSchema>;
export type UpdateQuestionKnowledgeMappingInput = z.infer<typeof UpdateQuestionKnowledgeMappingSchema>;