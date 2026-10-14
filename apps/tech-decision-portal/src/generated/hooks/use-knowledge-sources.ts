import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { KnowledgeSourcesService } from "../services/knowledge-sources-service";
import type { KnowledgeSources } from "../models/knowledge-sources-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all KnowledgeSources records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, title, businessArea, description, intendedUse, keyTopicsCovered, knowledgeSourceName, knowledgeSourceType, limitations, owner, purpose, sourceID, urllink
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useKnowledgeSourcesList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["knowledgeSources-list", options],
    queryFn: () => KnowledgeSourcesService.getAll(options),
  });
}

/**
 * Retrieve a single KnowledgeSources record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useKnowledgeSources(id: string) {
  return useQuery({
    queryKey: ["knowledgeSources", id],
    queryFn: () => KnowledgeSourcesService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new KnowledgeSources record.
 * @remarks Form validation: use CreateKnowledgeSourcesSchema with zodResolver for type-safe create forms
 */
export function useCreateKnowledgeSources() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<KnowledgeSources, "id">) => KnowledgeSourcesService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["knowledgeSources-list"] });
    },
  });
}

/**
 * Update an existing KnowledgeSources record.
 * @remarks Form validation: use UpdateKnowledgeSourcesSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateKnowledgeSources() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<KnowledgeSources, "id">>;
    }) => KnowledgeSourcesService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["knowledgeSources-list"] });
      client.invalidateQueries({ queryKey: ["knowledgeSources", variables.id] });
    },
  });
}

/**
 * Delete a KnowledgeSources record by its unique identifier.
 */
export function useDeleteKnowledgeSources() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => KnowledgeSourcesService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["knowledgeSources-list"] });
      client.invalidateQueries({ queryKey: ["knowledgeSources", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const KnowledgeSources_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { KnowledgeSourcesSchema, CreateKnowledgeSourcesSchema, UpdateKnowledgeSourcesSchema } from "../validators/knowledge-sources-validator";
export type { KnowledgeSourcesInput, CreateKnowledgeSourcesInput, UpdateKnowledgeSourcesInput } from "../validators/knowledge-sources-validator";