export interface SharePointFieldMapping {
  displayName?: string;
  internalName?: string;
  kind?: 'lookup';
}

export interface SharePointListConfig {
  name: string;
  fields: Record<string, SharePointFieldMapping>;
}

const standardFields = (names: Record<string, string>): Record<string, SharePointFieldMapping> =>
  Object.fromEntries(Object.entries(names).map(([property, displayName]) => [property, { displayName }]));

const decisionFrameworkFieldOrder = [
  'field112OfficeOfRequester',
  'field213WhatIsTheTransportationProblemYouAreTryingToSolve',
  'field314IsThereDataOrDocumentedEvidenceThatConfirmsThisProblemExists',
  'field414aIfYesWhatDoesTheEvidenceShowAboutTheFrequencySeverityOrBreadthOfTheProblem',
  'field515WhoIsAffectedByThisProblemAndHow',
  'field616WhatIsTheImpetusForSolvingThisProblemNowieARegulationRequiringComplianceASynergyWithAnotherInvestment',
  'field717DescribeTheProposedTechnologySolutionToTheStatedProblem',
  'field818IsThisTechnologySolutionPartOfAnActiveGDOTProgram',
  'field918aWhichGDOTProgram',
  'field1018bDoYouAnticipateNeedingMoreThanA20IncreaseFromCurrentFunding',
  'field1118cDoYouAlreadyHaveAFundingSourceIdentified',
  'field1219WhichOfYourOfficesPerformanceMetricsasCurrentlyTrackedWithOPMRDoesThisSolutionAlignWith',
  'field13110IsTheSolutionClassifiedAsTransportationTechnologyOrBusinessTechnology',
  'field1421IsThisTechnologySolutionEnvisionedAsAPilotOrAFullDeployment',
  'field1521aIfThisIsAFullDeploymentDescribeAnyRelevantPastPilotsOrDeploymentsCompletedByGDOTOrPeerAgenciesAndApplicableLessonsLearned',
  'field1621bIfThisIsAPilotWhatWouldBeTheScaleOfAFullDeployment',
  'field1722WhichTechnologyComponentsDoesTheTechnologySolutionInclude',
  'field1822aForEachTechnologyComponentSelectedPleaseDescribeTheComponent',
  'field1923WhatTypesOfBenefitsWouldThisTechnologyProvide',
  'field2024WhoAreThePrimaryBeneficiariesOfThisTechnology',
  'field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology',
  'field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology',
  'field2331ForEachComponentIdentifiedInStep2HardwareSoftwareOrSaaSFacilitiesCloudServicesTelecomOtherPleaseDescribeAnswerTheFollowing',
  'field2431aDoesThisComponentNeedToBePurchasedYesNo',
  'field2531bIsThereAVendorIdentifiedYesNoScore',
  'field2631cCanItBeProcuredThroughTheStatewideContractYesNoScore',
  'field2731dWhoWillOwnTheComponentOpenendedScore',
  'field2831eWhoWillOperatemaintainTheComponentOpenendedScore',
  'field2931fDescribeAnyInternalStakeholdersWhoWillUseOrInteractWithTheComponentOpenended',
  'field3031gDescribeAnyAdditionalExternalStakeholderspartnersThatShouldBeConsideredForTheDeploymentOpenended',
  'field3132WhatIsTheEstimatedTimelineForImplementationpotentialStartDateAndOverallDurationAnticipatedFromApprovalThroughToDeployment',
  'field3233WouldInternalOrExternalProcessesNeedToChangeFromCurrentPracticesToUseThisTechnologySuccessfullyScore',
  'field3333aIfYesHowSignificantWouldTheChangeBeScore',
  'field3434DoesThisTechnologySolutionAdhereToFHWAUSDOTStandardsAndGuidanceScore',
  'field3535IfFederalFundingIsRequiredAreAllComponentsCompliantWithTheBuildAmericaBuyAmericaRequirementsScore',
  'field3636HaveYouConsultedWithLegalToIdentifyPotentialLegalRisksScore',
  'field3736aIfYesWhatRisksHaveBeenIdentified',
  'field3837DescribeHowThisTechnologySolutionAlignsWithGDOTITsStrategicPlanScore',
  'field3938DoesTheSolutionUtilizeOpenStandardsAndSupportInteroperabilityWithExistingOrPlannedGDOTSystemsDataPlatformsAndCommunicationNetworksScore',
  'field4038aIfYesExplainHow',
  'field4139DoesThisSolutionRelyOnAProprietaryVendorPlatformOrDataStructureScore',
  'field4239aIfYesExplainHowYouDecidedOnThisSelectionAndWhyOtherOptionsAreNotViable',
  'field43310DoesThisTechnologyGenerateOrRelyOnDataAnswerTypeYesNo',
  'field44310aIsTheVolumeOfDataManageableWithinGDOTsExistingDataStorageScore',
  'field45310bHasDataOwnershipBeenEstablishedScore',
  'field46310cAreTheNecessaryDataGovernanceStructuresInPlaceScore',
  'field47310ciIfNoIsThereAPlanToEstablishTheseGovernanceStandardsScore',
  'field48311AreThereAlreadyCybersecurityMeasuresThatWouldProtectTheSystemsDataAndInfrastructureInvestmentsScore',
  'field49311aIfNoIsThereAPlanToExpandCybersecurityForThisDeploymentScore',
  'field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore',
  'field51313WhichOfGDOTsPrioritiesFromTheStatewideStrategicTransportationPlanSSTPSWTPDoesTheSolutionAlignWithScore',
  'field52314WhichOfTheFollowingFocusAreasFromTheStatewideStrategicTransportationPlanSSTPSWTPDoesThisSolutionBestAlignWithScore',
  'field53315BeyondTheMeasuresCurrentlyBeingAssessedForYourOfficeasAnsweredInQuestionXXAreThereAnyAdditionalPerformanceMeasuresThatWillBeTrackedForThisDeploymentieOtherOfficesPerformanceMetricsOrNewPerformanceMetrics',
  'field54316CanABaselineBeEstablishedToMeasurePerformanceBeforeAndAfterImplementationScore',
  'field55317IfThisIsAPilotWouldThePerformanceMetricsChangeIfwhenTheTechnologySolutionIsScaledToFullDeployment',
  'field56317aIfYesExplainHowTheMetricsWouldChangeBetweenThePilotAndFullDeployment',
  'field57318WillTheTechnologySolutionRequireAdditionalStaffSupportScore',
  'field58318aHowManyAdditionalStaffDoYouThinkWillBeNeeded',
  'field59318bIsThisAdditionalSupportEnvisionedToBeGDOTStaffOrExternalConsultantSupportScore',
  'field60318cAreTheNewPositionsHighlySpecializedWithSpecificCertificationsScore',
  'field61319DoesGDOTHaveTheKnowledgeAndTrainingNeededToManageThisTechnologyTodayScore',
  'field62319aIfNoWhatTypesOfTrainingOrUpskillingWouldBeRequiredAndInWhatFormat',
  'field63320WouldInternalRolesNeedToChangeFromCurrentRolesresponsibilitiesToUseThisTechnologySuccessfullyScore',
  'field64320aIfYesHowSignificantWouldTheChangeBeScore',
  'field65321DoesThisTechnologySolutionLeverageExistingSystemsDataAndorOtherInvestmentsScore',
  'field66321aIfYesListTheCurrentSystemsDataAndorInvestmentThatCanBeLeveragedAndWhereTheseAreCurrentlyOwnedmaintainedusedScore',
  'field67322CanThisTechnologySolutionBenefitMultipleOfficesScore',
  'field68322aIfYesListWhichOfficesItBenefitsAndHow',
  'field69323DoesThisSolutionSupportOtherTechnologiesOrProgramsThatGDOTHasAlreadyInvestedInScore',
  'field70323aIfYesExplainHow',
  'field71324WhatLongtermCapabilitiesCouldThisTechnologyInvestmentEnableAcrossGDOT',
  'field72325DoesThisTechnologyEnableOrSupportAnAlternativeDeliveryModelScore',
  'field73325aIfYesWhichDeliveryModelsDoesThisTechnologySupportOrEnable',
  'field74326IsThereAnOpportunityForThisInitiativeToGenerateRevenueToOffsetProgramCostsScore',
  'field75326aIfYesBrieflyDescribeTheRevenueOpportunityAndTheAssociatedBusinessModelForRevenueGeneration',
  'field76327CouldThisQualifyForGrantsOrExternalFundingScore',
  'field77327aIfYesWhichOpportunitiesHaveBeenIdentifiedScore',
  'field78328DevelopARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To327',
] as const;

const decisionFrameworkFields: Record<string, SharePointFieldMapping> = Object.fromEntries(
  decisionFrameworkFieldOrder.map((property, index) => [property, { internalName: `field_${index + 1}` }]),
);

export const SHAREPOINT_SITE_HOSTNAME = APP_ENV.SHAREPOINT_HOSTNAME?.trim() ?? '';
export const SHAREPOINT_SITE_PATH = APP_ENV.SHAREPOINT_SITE_PATH?.trim().replace(/^\/+|\/+$/g, '') ?? '';
export const SHAREPOINT_SITE_URL = SHAREPOINT_SITE_HOSTNAME && SHAREPOINT_SITE_PATH
  ? `https://${SHAREPOINT_SITE_HOSTNAME}/${SHAREPOINT_SITE_PATH}`
  : '';

export const SHAREPOINT_LISTS = {
  AssesmentSynopsis: {
    name: 'assesmentsynopsis',
    fields: standardFields({
      title: 'Title',
      doesItAlignWithGDOTStrategicGoals: 'Does it align with GDOT strategic goals?',
      doesItImproveAssetManagement: 'Does it improve asset management?',
      doesItImproveAssetMonitoring: 'Does it improve asset monitoring?',
      doesItImproveMultimodalConnectivity: 'Does it improve multimodal connectivity?',
      doesItImproveMultimodalSafety: 'Does it improve multimodal safety?',
      doesItImproveProjectDeliveryCosts: 'Does it improve project delivery costs?',
      doesItImproveProjectDeliverySchedules: 'Does it improve project delivery schedules?',
      doesItImproveTravelTimeReliability: 'Does it improve travel time reliability?',
      emailID: 'EmailID',
      hasItBeenDemonstratedElsewhere: 'Has it been demonstrated elsewhere?',
      isThereAlreadyASolutionInPlaceThatYouAreTryingToImprove: 'Is there already a solution in place that you are trying to improve?',
      isThereDocumentedEvidenceThatConfirmsThisProblemExists: 'Is there documented evidence that confirms this problem exists?',
      whatBenefitsDoesItDeliver: 'What benefits does it deliver?',
      whatIsTheDeploymentFormat: 'What is the deployment format?',
      whatIsTheIntendedOutcome: 'What is the intended outcome?',
      whatIsTheTechnologySolution: 'What is the technology solution?',
      whatIsTheTransportationProblemYouAreTryingToSolve: 'What is the transportation problem you are trying to solve?',
      whatSafetyBenefitsAreExpected: 'What safety benefits are expected?',
      whatTechnologyTypeIsInvolved: 'What technology type is involved?',
      whoBenefitsFromIt: 'Who benefits from it?',
      whoIsAffectedByThisProblemAndHow: 'Who is affected by this problem and how?',
    }),
  },
  PJSQuestions: {
    name: 'PJS_Questions',
    fields: {},
  },
  QuestionKnowledgeMapping: {
    name: 'questionknowledgemapping',
    fields: {
      title: { displayName: 'Title' },
      knowledge1: { displayName: 'Knowledge1', kind: 'lookup' },
      knowledge2: { displayName: 'Knowledge2', kind: 'lookup' },
      knowledge3: { displayName: 'Knowledge3', kind: 'lookup' },
      knowledge4: { displayName: 'Knowledge4', kind: 'lookup' },
      knowledge5: { displayName: 'Knowledge5', kind: 'lookup' },
      knowledgeMapping: { displayName: 'KnowledgeMapping' },
      questionID: { displayName: 'QuestionID' },
      questionText: { displayName: 'QuestionText' },
    },
  },
  KnowledgeSources: {
    name: 'knowledgesources',
    fields: standardFields({
      title: 'Title',
      businessArea: 'BusinessArea',
      description: 'Description',
      intendedUse: 'IntendedUse',
      keyTopicsCovered: 'KeyTopicsCovered',
      knowledgeSourceName: 'KnowledgeSourceName',
      knowledgeSourceType: 'KnowledgeSourceType',
      limitations: 'Limitations',
      owner: 'Owner',
      purpose: 'Purpose',
      sourceID: 'SourceID',
      urllink: 'Urllink',
    }),
  },
  BlueprintQuestions: {
    name: 'blueprintquestions',
    fields: standardFields({
      title: 'Title',
      questionDescription: 'QuestionDescription',
      questionID: 'QuestionID',
    }),
  },
  DecisionFrameworkQuestions: {
    name: 'decisionframeworkquestions',
    fields: {
      title: { internalName: 'Title' },
      ...decisionFrameworkFields,
      // TODO: Confirm internal names before persisting submitter email, status, or submission timestamps.
    },
  },
} satisfies Record<string, SharePointListConfig>;

export type SharePointListKey = keyof typeof SHAREPOINT_LISTS;