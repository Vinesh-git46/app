import { z } from 'zod';

/**
 * Zod schema for AssesmentSynopsis validation
 */
export const AssesmentSynopsisSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  doesItAlignWithGDOTStrategicGoals: z.string().optional(),
  doesItImproveAssetManagement: z.string().optional(),
  doesItImproveAssetMonitoring: z.string().optional(),
  doesItImproveMultimodalConnectivity: z.string().optional(),
  doesItImproveMultimodalSafety: z.string().optional(),
  doesItImproveProjectDeliveryCosts: z.string().optional(),
  doesItImproveProjectDeliverySchedules: z.string().optional(),
  doesItImproveTravelTimeReliability: z.string().optional(),
  emailID: z.string().optional(),
  hasItBeenDemonstratedElsewhere: z.string().optional(),
  isThereAlreadyASolutionInPlaceThatYouAreTryingToImprove: z.string().optional(),
  isThereDocumentedEvidenceThatConfirmsThisProblemExists: z.string().optional(),
  whatBenefitsDoesItDeliver: z.string().optional(),
  whatIsTheDeploymentFormat: z.string().optional(),
  whatIsTheIntendedOutcome: z.string().optional(),
  whatIsTheTechnologySolution: z.string().optional(),
  whatIsTheTransportationProblemYouAreTryingToSolve: z.string().optional(),
  whatSafetyBenefitsAreExpected: z.string().optional(),
  whatTechnologyTypeIsInvolved: z.string().optional(),
  whoBenefitsFromIt: z.string().optional(),
  whoIsAffectedByThisProblemAndHow: z.string().optional(),
});

/**
 * Schema for creating a new AssesmentSynopsis (omits system-generated ID)
 */
export const CreateAssesmentSynopsisSchema = AssesmentSynopsisSchema.omit({ id: true });

/**
 * Schema for updating an existing AssesmentSynopsis
 */
export const UpdateAssesmentSynopsisSchema = AssesmentSynopsisSchema;

export type AssesmentSynopsisInput = z.infer<typeof AssesmentSynopsisSchema>;
export type CreateAssesmentSynopsisInput = z.infer<typeof CreateAssesmentSynopsisSchema>;
export type UpdateAssesmentSynopsisInput = z.infer<typeof UpdateAssesmentSynopsisSchema>;