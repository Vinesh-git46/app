import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { QuestionKnowledgeMappingService } from "../services/question-knowledge-mapping-service";
import type { QuestionKnowledgeMapping } from "../models/question-knowledge-mapping-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all QuestionKnowledgeMapping records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, title, knowledgeMapping, questionID, questionText
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useQuestionKnowledgeMappingList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["questionKnowledgeMapping-list", options],
    queryFn: () => QuestionKnowledgeMappingService.getAll(options),
  });
}

/**
 * Retrieve a single QuestionKnowledgeMapping record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useQuestionKnowledgeMapping(id: string) {
  return useQuery({
    queryKey: ["questionKnowledgeMapping", id],
    queryFn: () => QuestionKnowledgeMappingService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new QuestionKnowledgeMapping record.
 * @remarks Form validation: use CreateQuestionKnowledgeMappingSchema with zodResolver for type-safe create forms
 */
export function useCreateQuestionKnowledgeMapping() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<QuestionKnowledgeMapping, "id">) => QuestionKnowledgeMappingService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["questionKnowledgeMapping-list"] });
    },
  });
}

/**
 * Update an existing QuestionKnowledgeMapping record.
 * @remarks Form validation: use UpdateQuestionKnowledgeMappingSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateQuestionKnowledgeMapping() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<QuestionKnowledgeMapping, "id">>;
    }) => QuestionKnowledgeMappingService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["questionKnowledgeMapping-list"] });
      client.invalidateQueries({ queryKey: ["questionKnowledgeMapping", variables.id] });
    },
  });
}

/**
 * Delete a QuestionKnowledgeMapping record by its unique identifier.
 */
export function useDeleteQuestionKnowledgeMapping() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => QuestionKnowledgeMappingService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["questionKnowledgeMapping-list"] });
      client.invalidateQueries({ queryKey: ["questionKnowledgeMapping", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const QuestionKnowledgeMapping_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { QuestionKnowledgeMappingSchema, CreateQuestionKnowledgeMappingSchema, UpdateQuestionKnowledgeMappingSchema } from "../validators/question-knowledge-mapping-validator";
export type { QuestionKnowledgeMappingInput, CreateQuestionKnowledgeMappingInput, UpdateQuestionKnowledgeMappingInput } from "../validators/question-knowledge-mapping-validator";