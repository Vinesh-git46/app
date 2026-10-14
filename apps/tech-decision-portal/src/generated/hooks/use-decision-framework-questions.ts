import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DecisionFrameworkQuestionsService } from "../services/decision-framework-questions-service";
import type { DecisionFrameworkQuestions } from "../models/decision-framework-questions-model";
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Retrieve all DecisionFrameworkQuestions records with optional filtering and sorting.
 * @param options Optional filtering and sorting options
 *   Available properties for sorting: id, title, field1018bDoYouAnticipateNeedingMoreThanA20IncreaseFromCurrentFunding, field1118cDoYouAlreadyHaveAFundingSourceIdentified, field112OfficeOfRequester, field1219WhichOfYourOfficesPerformanceMetricsasCurrentlyTrackedWithOPMRDoesThisSolutionAlignWith, field13110IsTheSolutionClassifiedAsTransportationTechnologyOrBusinessTechnology, field1421IsThisTechnologySolutionEnvisionedAsAPilotOrAFullDeployment, field1521aIfThisIsAFullDeploymentDescribeAnyRelevantPastPilotsOrDeploymentsCompletedByGDOTOrPeerAgenciesAndApplicableLessonsLearned, field1621bIfThisIsAPilotWhatWouldBeTheScaleOfAFullDeployment, field1722WhichTechnologyComponentsDoesTheTechnologySolutionInclude, field1822aForEachTechnologyComponentSelectedPleaseDescribeTheComponent, field1923WhatTypesOfBenefitsWouldThisTechnologyProvide, field2024WhoAreThePrimaryBeneficiariesOfThisTechnology, field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology, field213WhatIsTheTransportationProblemYouAreTryingToSolve, field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology, field2331ForEachComponentIdentifiedInStep2HardwareSoftwareOrSaaSFacilitiesCloudServicesTelecomOtherPleaseDescribeAnswerTheFollowing, field2431aDoesThisComponentNeedToBePurchasedYesNo, field2531bIsThereAVendorIdentifiedYesNoScore, field2631cCanItBeProcuredThroughTheStatewideContractYesNoScore, field2731dWhoWillOwnTheComponentOpenendedScore, field2831eWhoWillOperatemaintainTheComponentOpenendedScore, field2931fDescribeAnyInternalStakeholdersWhoWillUseOrInteractWithTheComponentOpenended, field3031gDescribeAnyAdditionalExternalStakeholderspartnersThatShouldBeConsideredForTheDeploymentOpenended, field3132WhatIsTheEstimatedTimelineForImplementationpotentialStartDateAndOverallDurationAnticipatedFromApprovalThroughToDeployment, field314IsThereDataOrDocumentedEvidenceThatConfirmsThisProblemExists, field3233WouldInternalOrExternalProcessesNeedToChangeFromCurrentPracticesToUseThisTechnologySuccessfullyScore, field3333aIfYesHowSignificantWouldTheChangeBeScore, field3434DoesThisTechnologySolutionAdhereToFHWAUSDOTStandardsAndGuidanceScore, field3535IfFederalFundingIsRequiredAreAllComponentsCompliantWithTheBuildAmericaBuyAmericaRequirementsScore, field3636HaveYouConsultedWithLegalToIdentifyPotentialLegalRisksScore, field3736aIfYesWhatRisksHaveBeenIdentified, field3837DescribeHowThisTechnologySolutionAlignsWithGDOTITsStrategicPlanScore, field3938DoesTheSolutionUtilizeOpenStandardsAndSupportInteroperabilityWithExistingOrPlannedGDOTSystemsDataPlatformsAndCommunicationNetworksScore, field4038aIfYesExplainHow, field4139DoesThisSolutionRelyOnAProprietaryVendorPlatformOrDataStructureScore, field414aIfYesWhatDoesTheEvidenceShowAboutTheFrequencySeverityOrBreadthOfTheProblem, field4239aIfYesExplainHowYouDecidedOnThisSelectionAndWhyOtherOptionsAreNotViable, field43310DoesThisTechnologyGenerateOrRelyOnDataAnswerTypeYesNo, field44310aIsTheVolumeOfDataManageableWithinGDOTsExistingDataStorageScore, field45310bHasDataOwnershipBeenEstablishedScore, field46310cAreTheNecessaryDataGovernanceStructuresInPlaceScore, field47310ciIfNoIsThereAPlanToEstablishTheseGovernanceStandardsScore, field48311AreThereAlreadyCybersecurityMeasuresThatWouldProtectTheSystemsDataAndInfrastructureInvestmentsScore, field49311aIfNoIsThereAPlanToExpandCybersecurityForThisDeploymentScore, field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore, field51313WhichOfGDOTsPrioritiesFromTheStatewideStrategicTransportationPlanSSTPSWTPDoesTheSolutionAlignWithScore, field515WhoIsAffectedByThisProblemAndHow, field52314WhichOfTheFollowingFocusAreasFromTheStatewideStrategicTransportationPlanSSTPSWTPDoesThisSolutionBestAlignWithScore, field53315BeyondTheMeasuresCurrentlyBeingAssessedForYourOfficeasAnsweredInQuestionXXAreThereAnyAdditionalPerformanceMeasuresThatWillBeTrackedForThisDeploymentieOtherOfficesPerformanceMetricsOrNewPerformanceMetrics, field54316CanABaselineBeEstablishedToMeasurePerformanceBeforeAndAfterImplementationScore, field55317IfThisIsAPilotWouldThePerformanceMetricsChangeIfwhenTheTechnologySolutionIsScaledToFullDeployment, field56317aIfYesExplainHowTheMetricsWouldChangeBetweenThePilotAndFullDeployment, field57318WillTheTechnologySolutionRequireAdditionalStaffSupportScore, field58318aHowManyAdditionalStaffDoYouThinkWillBeNeeded, field59318bIsThisAdditionalSupportEnvisionedToBeGDOTStaffOrExternalConsultantSupportScore, field60318cAreTheNewPositionsHighlySpecializedWithSpecificCertificationsScore, field61319DoesGDOTHaveTheKnowledgeAndTrainingNeededToManageThisTechnologyTodayScore, field616WhatIsTheImpetusForSolvingThisProblemNowieARegulationRequiringComplianceASynergyWithAnotherInvestment, field62319aIfNoWhatTypesOfTrainingOrUpskillingWouldBeRequiredAndInWhatFormat, field63320WouldInternalRolesNeedToChangeFromCurrentRolesresponsibilitiesToUseThisTechnologySuccessfullyScore, field64320aIfYesHowSignificantWouldTheChangeBeScore, field65321DoesThisTechnologySolutionLeverageExistingSystemsDataAndorOtherInvestmentsScore, field66321aIfYesListTheCurrentSystemsDataAndorInvestmentThatCanBeLeveragedAndWhereTheseAreCurrentlyOwnedmaintainedusedScore, field67322CanThisTechnologySolutionBenefitMultipleOfficesScore, field68322aIfYesListWhichOfficesItBenefitsAndHow, field69323DoesThisSolutionSupportOtherTechnologiesOrProgramsThatGDOTHasAlreadyInvestedInScore, field70323aIfYesExplainHow, field71324WhatLongtermCapabilitiesCouldThisTechnologyInvestmentEnableAcrossGDOT, field717DescribeTheProposedTechnologySolutionToTheStatedProblem, field72325DoesThisTechnologyEnableOrSupportAnAlternativeDeliveryModelScore, field73325aIfYesWhichDeliveryModelsDoesThisTechnologySupportOrEnable, field74326IsThereAnOpportunityForThisInitiativeToGenerateRevenueToOffsetProgramCostsScore, field75326aIfYesBrieflyDescribeTheRevenueOpportunityAndTheAssociatedBusinessModelForRevenueGeneration, field76327CouldThisQualifyForGrantsOrExternalFundingScore, field77327aIfYesWhichOpportunitiesHaveBeenIdentifiedScore, field78328DevelopARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To327, field818IsThisTechnologySolutionPartOfAnActiveGDOTProgram, field918aWhichGDOTProgram
 *   Filtering supports OData syntax, e.g., "status eq 'active'"
 */
export function useDecisionFrameworkQuestionsList(options?: IOperationOptions) {
  return useQuery({
    queryKey: ["decisionFrameworkQuestions-list", options],
    queryFn: () => DecisionFrameworkQuestionsService.getAll(options),
  });
}

/**
 * Retrieve a single DecisionFrameworkQuestions record by its unique identifier.
 * @param id The id of the record (must be a valid UUID)
 */
export function useDecisionFrameworkQuestions(id: string) {
  return useQuery({
    queryKey: ["decisionFrameworkQuestions", id],
    queryFn: () => DecisionFrameworkQuestionsService.get(id),
    enabled: !!id && UUID_REGEX.test(id),
  });
}

/**
 * Create a new DecisionFrameworkQuestions record.
 * @remarks Form validation: use CreateDecisionFrameworkQuestionsSchema with zodResolver for type-safe create forms
 */
export function useCreateDecisionFrameworkQuestions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<DecisionFrameworkQuestions, "id">) => DecisionFrameworkQuestionsService.create(data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["decisionFrameworkQuestions-list"] });
    },
  });
}

/**
 * Update an existing DecisionFrameworkQuestions record.
 * @remarks Form validation: use UpdateDecisionFrameworkQuestionsSchema.partial().omit({ id: true }) with zodResolver for edit forms (matches changedFields input)
 */
export function useUpdateDecisionFrameworkQuestions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      changedFields,
    }: {
      id: string;
      changedFields: Partial<Omit<DecisionFrameworkQuestions, "id">>;
    }) => DecisionFrameworkQuestionsService.update(id, changedFields),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ["decisionFrameworkQuestions-list"] });
      client.invalidateQueries({ queryKey: ["decisionFrameworkQuestions", variables.id] });
    },
  });
}

/**
 * Delete a DecisionFrameworkQuestions record by its unique identifier.
 */
export function useDeleteDecisionFrameworkQuestions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => DecisionFrameworkQuestionsService.delete(id),
    onSuccess: (_data, id) => {
      client.invalidateQueries({ queryKey: ["decisionFrameworkQuestions-list"] });
      client.invalidateQueries({ queryKey: ["decisionFrameworkQuestions", id] });
    },
  });
}

/** Data source type for this table — drives InMemoryDataBanner visibility. */
export const DecisionFrameworkQuestions_DATA_SOURCE_TYPE = 'SharePoint' as const;

export { DecisionFrameworkQuestionsSchema, CreateDecisionFrameworkQuestionsSchema, UpdateDecisionFrameworkQuestionsSchema } from "../validators/decision-framework-questions-validator";
export type { DecisionFrameworkQuestionsInput, CreateDecisionFrameworkQuestionsInput, UpdateDecisionFrameworkQuestionsInput } from "../validators/decision-framework-questions-validator";