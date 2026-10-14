import { z } from 'zod';

/**
 * Zod schema for DecisionFrameworkQuestions validation
 */
export const DecisionFrameworkQuestionsSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  field1018bDoYouAnticipateNeedingMoreThanA20IncreaseFromCurrentFunding: z.string().optional(),
  field1118cDoYouAlreadyHaveAFundingSourceIdentified: z.string().optional(),
  field112OfficeOfRequester: z.string().optional(),
  field1219WhichOfYourOfficesPerformanceMetricsasCurrentlyTrackedWithOPMRDoesThisSolutionAlignWith: z.string().optional(),
  field13110IsTheSolutionClassifiedAsTransportationTechnologyOrBusinessTechnology: z.string().optional(),
  field1421IsThisTechnologySolutionEnvisionedAsAPilotOrAFullDeployment: z.string().optional(),
  field1521aIfThisIsAFullDeploymentDescribeAnyRelevantPastPilotsOrDeploymentsCompletedByGDOTOrPeerAgenciesAndApplicableLessonsLearned: z.string().optional(),
  field1621bIfThisIsAPilotWhatWouldBeTheScaleOfAFullDeployment: z.string().optional(),
  field1722WhichTechnologyComponentsDoesTheTechnologySolutionInclude: z.string().optional(),
  field1822aForEachTechnologyComponentSelectedPleaseDescribeTheComponent: z.string().optional(),
  field1923WhatTypesOfBenefitsWouldThisTechnologyProvide: z.string().optional(),
  field2024WhoAreThePrimaryBeneficiariesOfThisTechnology: z.string().optional(),
  field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology: z.string().optional(),
  field213WhatIsTheTransportationProblemYouAreTryingToSolve: z.string().optional(),
  field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology: z.string().optional(),
  field2331ForEachComponentIdentifiedInStep2HardwareSoftwareOrSaaSFacilitiesCloudServicesTelecomOtherPleaseDescribeAnswerTheFollowing: z.string().optional(),
  field2431aDoesThisComponentNeedToBePurchasedYesNo: z.string().optional(),
  field2531bIsThereAVendorIdentifiedYesNoScore: z.string().optional(),
  field2631cCanItBeProcuredThroughTheStatewideContractYesNoScore: z.string().optional(),
  field2731dWhoWillOwnTheComponentOpenendedScore: z.string().optional(),
  field2831eWhoWillOperatemaintainTheComponentOpenendedScore: z.string().optional(),
  field2931fDescribeAnyInternalStakeholdersWhoWillUseOrInteractWithTheComponentOpenended: z.string().optional(),
  field3031gDescribeAnyAdditionalExternalStakeholderspartnersThatShouldBeConsideredForTheDeploymentOpenended: z.string().optional(),
  field3132WhatIsTheEstimatedTimelineForImplementationpotentialStartDateAndOverallDurationAnticipatedFromApprovalThroughToDeployment: z.string().optional(),
  field314IsThereDataOrDocumentedEvidenceThatConfirmsThisProblemExists: z.string().optional(),
  field3233WouldInternalOrExternalProcessesNeedToChangeFromCurrentPracticesToUseThisTechnologySuccessfullyScore: z.string().optional(),
  field3333aIfYesHowSignificantWouldTheChangeBeScore: z.string().optional(),
  field3434DoesThisTechnologySolutionAdhereToFHWAUSDOTStandardsAndGuidanceScore: z.string().optional(),
  field3535IfFederalFundingIsRequiredAreAllComponentsCompliantWithTheBuildAmericaBuyAmericaRequirementsScore: z.string().optional(),
  field3636HaveYouConsultedWithLegalToIdentifyPotentialLegalRisksScore: z.string().optional(),
  field3736aIfYesWhatRisksHaveBeenIdentified: z.string().optional(),
  field3837DescribeHowThisTechnologySolutionAlignsWithGDOTITsStrategicPlanScore: z.string().optional(),
  field3938DoesTheSolutionUtilizeOpenStandardsAndSupportInteroperabilityWithExistingOrPlannedGDOTSystemsDataPlatformsAndCommunicationNetworksScore: z.string().optional(),
  field4038aIfYesExplainHow: z.string().optional(),
  field4139DoesThisSolutionRelyOnAProprietaryVendorPlatformOrDataStructureScore: z.string().optional(),
  field414aIfYesWhatDoesTheEvidenceShowAboutTheFrequencySeverityOrBreadthOfTheProblem: z.string().optional(),
  field4239aIfYesExplainHowYouDecidedOnThisSelectionAndWhyOtherOptionsAreNotViable: z.string().optional(),
  field43310DoesThisTechnologyGenerateOrRelyOnDataAnswerTypeYesNo: z.string().optional(),
  field44310aIsTheVolumeOfDataManageableWithinGDOTsExistingDataStorageScore: z.string().optional(),
  field45310bHasDataOwnershipBeenEstablishedScore: z.string().optional(),
  field46310cAreTheNecessaryDataGovernanceStructuresInPlaceScore: z.string().optional(),
  field47310ciIfNoIsThereAPlanToEstablishTheseGovernanceStandardsScore: z.string().optional(),
  field48311AreThereAlreadyCybersecurityMeasuresThatWouldProtectTheSystemsDataAndInfrastructureInvestmentsScore: z.string().optional(),
  field49311aIfNoIsThereAPlanToExpandCybersecurityForThisDeploymentScore: z.string().optional(),
  field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore: z.string().optional(),
  field51313WhichOfGDOTsPrioritiesFromTheStatewideStrategicTransportationPlanSSTPSWTPDoesTheSolutionAlignWithScore: z.string().optional(),
  field515WhoIsAffectedByThisProblemAndHow: z.string().optional(),
  field52314WhichOfTheFollowingFocusAreasFromTheStatewideStrategicTransportationPlanSSTPSWTPDoesThisSolutionBestAlignWithScore: z.string().optional(),
  field53315BeyondTheMeasuresCurrentlyBeingAssessedForYourOfficeasAnsweredInQuestionXXAreThereAnyAdditionalPerformanceMeasuresThatWillBeTrackedForThisDeploymentieOtherOfficesPerformanceMetricsOrNewPerformanceMetrics: z.string().optional(),
  field54316CanABaselineBeEstablishedToMeasurePerformanceBeforeAndAfterImplementationScore: z.string().optional(),
  field55317IfThisIsAPilotWouldThePerformanceMetricsChangeIfwhenTheTechnologySolutionIsScaledToFullDeployment: z.string().optional(),
  field56317aIfYesExplainHowTheMetricsWouldChangeBetweenThePilotAndFullDeployment: z.string().optional(),
  field57318WillTheTechnologySolutionRequireAdditionalStaffSupportScore: z.string().optional(),
  field58318aHowManyAdditionalStaffDoYouThinkWillBeNeeded: z.string().optional(),
  field59318bIsThisAdditionalSupportEnvisionedToBeGDOTStaffOrExternalConsultantSupportScore: z.string().optional(),
  field60318cAreTheNewPositionsHighlySpecializedWithSpecificCertificationsScore: z.string().optional(),
  field61319DoesGDOTHaveTheKnowledgeAndTrainingNeededToManageThisTechnologyTodayScore: z.string().optional(),
  field616WhatIsTheImpetusForSolvingThisProblemNowieARegulationRequiringComplianceASynergyWithAnotherInvestment: z.string().optional(),
  field62319aIfNoWhatTypesOfTrainingOrUpskillingWouldBeRequiredAndInWhatFormat: z.string().optional(),
  field63320WouldInternalRolesNeedToChangeFromCurrentRolesresponsibilitiesToUseThisTechnologySuccessfullyScore: z.string().optional(),
  field64320aIfYesHowSignificantWouldTheChangeBeScore: z.string().optional(),
  field65321DoesThisTechnologySolutionLeverageExistingSystemsDataAndorOtherInvestmentsScore: z.string().optional(),
  field66321aIfYesListTheCurrentSystemsDataAndorInvestmentThatCanBeLeveragedAndWhereTheseAreCurrentlyOwnedmaintainedusedScore: z.string().optional(),
  field67322CanThisTechnologySolutionBenefitMultipleOfficesScore: z.string().optional(),
  field68322aIfYesListWhichOfficesItBenefitsAndHow: z.string().optional(),
  field69323DoesThisSolutionSupportOtherTechnologiesOrProgramsThatGDOTHasAlreadyInvestedInScore: z.string().optional(),
  field70323aIfYesExplainHow: z.string().optional(),
  field71324WhatLongtermCapabilitiesCouldThisTechnologyInvestmentEnableAcrossGDOT: z.string().optional(),
  field717DescribeTheProposedTechnologySolutionToTheStatedProblem: z.string().optional(),
  field72325DoesThisTechnologyEnableOrSupportAnAlternativeDeliveryModelScore: z.string().optional(),
  field73325aIfYesWhichDeliveryModelsDoesThisTechnologySupportOrEnable: z.string().optional(),
  field74326IsThereAnOpportunityForThisInitiativeToGenerateRevenueToOffsetProgramCostsScore: z.string().optional(),
  field75326aIfYesBrieflyDescribeTheRevenueOpportunityAndTheAssociatedBusinessModelForRevenueGeneration: z.string().optional(),
  field76327CouldThisQualifyForGrantsOrExternalFundingScore: z.string().optional(),
  field77327aIfYesWhichOpportunitiesHaveBeenIdentifiedScore: z.string().optional(),
  field78328DevelopARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To327: z.string().optional(),
  field818IsThisTechnologySolutionPartOfAnActiveGDOTProgram: z.string().optional(),
  field918aWhichGDOTProgram: z.string().optional(),
});

/**
 * Schema for creating a new DecisionFrameworkQuestions (omits system-generated ID)
 */
export const CreateDecisionFrameworkQuestionsSchema = DecisionFrameworkQuestionsSchema.omit({ id: true });

/**
 * Schema for updating an existing DecisionFrameworkQuestions
 */
export const UpdateDecisionFrameworkQuestionsSchema = DecisionFrameworkQuestionsSchema;

export type DecisionFrameworkQuestionsInput = z.infer<typeof DecisionFrameworkQuestionsSchema>;
export type CreateDecisionFrameworkQuestionsInput = z.infer<typeof CreateDecisionFrameworkQuestionsSchema>;
export type UpdateDecisionFrameworkQuestionsInput = z.infer<typeof UpdateDecisionFrameworkQuestionsSchema>;