import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AssesmentSynopsisService } from "../services/assesment-synopsis-service";
import type { AssesmentSynopsis } from "../models/assesment-synopsis-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all AssesmentSynopsis records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, title, doesItAlignWithGDOTStrategicGoals, doesItImproveAssetManagement, doesItImproveAssetMonitoring, doesItImproveMultimodalConnectivity, doesItImproveMultimodalSafety, doesItImproveProjectDeliveryCosts, doesItImproveProjectDeliverySchedules, doesItImproveTravelTimeReliability, emailID, hasItBeenDemonstratedElsewhere, isThereAlreadyASolutionInPlaceThatYouAreTryingToImprove, isThereDocumentedEvidenceThatConfirmsThisProblemExists, whatBenefitsDoesItDeliver, whatIsTheDeploymentFormat, whatIsTheIntendedOutcome, whatIsTheTechnologySolution, whatIsTheTransportationProblemYouAreTryingToSolve, whatSafetyBenefitsAreExpected, whatTechnologyTypeIsInvolved, whoBenefitsFromIt, whoIsAffectedByThisProblemAndHow
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useAssesmentSynopsisList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["assesmentSynopsis-list", options],
    queryFn: () => AssesmentSynopsisService.getAll(options),
  });
}

/**
 * Retrieve a single AssesmentSynopsis record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useAssesmentSynopsis(id: string) {
  return useQuery({
    queryKey: ["assesmentSynopsis", id],
    queryFn: () => AssesmentSynopsisService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new AssesmentSynopsis record.
 * @remarks Form validation: use CreateAssesmentSynopsisSchema with zodResolver for type-safe create forms
 */
export function useCreateAssesmentSynopsis() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<AssesmentSynopsis, "id">) => AssesmentSynopsisService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["assesmentSynopsis-list"] });
    },
  });
}

/**
 * Update an existing AssesmentSynopsis record.
 * @remarks Form validation: use UpdateAssesmentSynopsisSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateAssesmentSynopsis() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<AssesmentSynopsis, "id">>;
    }) => AssesmentSynopsisService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["assesmentSynopsis-list"] });
      client.invalidateQueries({ queryKey: ["assesmentSynopsis", variables.id] });
    },
  });
}

/**
 * Delete a AssesmentSynopsis record by its unique identifier.
 */
export function useDeleteAssesmentSynopsis() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => AssesmentSynopsisService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["assesmentSynopsis-list"] });
      client.invalidateQueries({ queryKey: ["assesmentSynopsis", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const AssesmentSynopsis_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { AssesmentSynopsisSchema, CreateAssesmentSynopsisSchema, UpdateAssesmentSynopsisSchema } from "../validators/assesment-synopsis-validator";
export type { AssesmentSynopsisInput, CreateAssesmentSynopsisInput, UpdateAssesmentSynopsisInput } from "../validators/assesment-synopsis-validator";