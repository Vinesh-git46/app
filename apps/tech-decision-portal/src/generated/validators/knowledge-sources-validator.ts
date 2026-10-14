import { z } from 'zod';

/**
 * Zod schema for KnowledgeSources validation
 */
export const KnowledgeSourcesSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  businessArea: z.string().optional(),
  description: z.string().optional(),
  intendedUse: z.string().optional(),
  keyTopicsCovered: z.string().optional(),
  knowledgeSourceName: z.string().optional(),
  knowledgeSourceType: z.string().optional(),
  limitations: z.string().optional(),
  owner: z.string().optional(),
  purpose: z.string().optional(),
  sourceID: z.string().optional(),
  urllink: z.string().optional(),
});

/**
 * Schema for creating a new KnowledgeSources (omits system-generated ID)
 */
export const CreateKnowledgeSourcesSchema = KnowledgeSourcesSchema.omit({ id: true });

/**
 * Schema for updating an existing KnowledgeSources
 */
export const UpdateKnowledgeSourcesSchema = KnowledgeSourcesSchema;

export type KnowledgeSourcesInput = z.infer<typeof KnowledgeSourcesSchema>;
export type CreateKnowledgeSourcesInput = z.infer<typeof CreateKnowledgeSourcesSchema>;
export type UpdateKnowledgeSourcesInput = z.infer<typeof UpdateKnowledgeSourcesSchema>;