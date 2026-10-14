import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BlueprintQuestionsService } from "../services/blueprint-questions-service";
import type { BlueprintQuestions } from "../models/blueprint-questions-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all BlueprintQuestions records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, title, questionDescription, questionID
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useBlueprintQuestionsList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["blueprintQuestions-list", options],
    queryFn: () => BlueprintQuestionsService.getAll(options),
  });
}

/**
 * Retrieve a single BlueprintQuestions record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useBlueprintQuestions(id: string) {
  return useQuery({
    queryKey: ["blueprintQuestions", id],
    queryFn: () => BlueprintQuestionsService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new BlueprintQuestions record.
 * @remarks Form validation: use CreateBlueprintQuestionsSchema with zodResolver for type-safe create forms
 */
export function useCreateBlueprintQuestions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<BlueprintQuestions, "id">) => BlueprintQuestionsService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["blueprintQuestions-list"] });
    },
  });
}

/**
 * Update an existing BlueprintQuestions record.
 * @remarks Form validation: use UpdateBlueprintQuestionsSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateBlueprintQuestions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<BlueprintQuestions, "id">>;
    }) => BlueprintQuestionsService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["blueprintQuestions-list"] });
      client.invalidateQueries({ queryKey: ["blueprintQuestions", variables.id] });
    },
  });
}

/**
 * Delete a BlueprintQuestions record by its unique identifier.
 */
export function useDeleteBlueprintQuestions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => BlueprintQuestionsService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["blueprintQuestions-list"] });
      client.invalidateQueries({ queryKey: ["blueprintQuestions", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const BlueprintQuestions_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { BlueprintQuestionsSchema, CreateBlueprintQuestionsSchema, UpdateBlueprintQuestionsSchema } from "../validators/blueprint-questions-validator";
export type { BlueprintQuestionsInput, CreateBlueprintQuestionsInput, UpdateBlueprintQuestionsInput } from "../validators/blueprint-questions-validator";