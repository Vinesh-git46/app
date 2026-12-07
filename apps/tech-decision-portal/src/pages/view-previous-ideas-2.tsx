import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';

import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Download, FileText, LoaderCircle, RefreshCw, Save, Upload } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';


import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useUser } from '@/hooks/use-user';
import { useBlueprintQuestionsList, useDecisionFrameworkQuestionsList } from '@/generated/hooks';
import type { BlueprintQuestions, DecisionFrameworkQuestions } from '@/generated/models';
import { saveSubmissionAnswersToSharePoint, type SharePointSubmissionAnswersInput } from '@/lib/sharepoint-submission-save';
import { attachDocumentsToSubmissionList, uploadDocumentToKnowledgeLibrary, type UploadedSharePointDocument } from '@/lib/sharepoint-document-upload';
import { cn } from '@/lib/utils';

type QuestionType = 'text' | 'multiline' | 'choice' | 'multi-choice' | 'yes-no' | 'number';
type FormData = Record<string, string>;
type Question = { name: string; label: string; columnLabel: string; number: number; type: QuestionType; required: boolean; options?: string[] };
type Section = { title: string; start: number; end: number; columnPrefix: string; subsections?: { title: string; start: number; end: number }[] };

const questionDefinitions: Array<{ name: keyof DecisionFrameworkQuestions; label: string }> = [
  { name: 'title', label: '1.1 Name of Requester' },
  { name: 'field112OfficeOfRequester', label: '1.2 Office of Requester' },
  { name: 'field213WhatIsTheTransportationProblemYouAreTryingToSolve', label: '1.3 What is the transportation problem you are trying to solve?' },
  { name: 'field314IsThereDataOrDocumentedEvidenceThatConfirmsThisProblemExists', label: '1.4 Is there data or documented evidence that confirms this problem exists?' },
  { name: 'field414aIfYesWhatDoesTheEvidenceShowAboutTheFrequencySeverityOrBreadthOfTheProblem', label: '1.4.a If yes, what does the evidence show about the frequency, severity, or breadth of the problem?' },
  { name: 'field515WhoIsAffectedByThisProblemAndHow', label: '1.5 Who is affected by this problem and how?' },
  { name: 'field616WhatIsTheImpetusForSolvingThisProblemNowieARegulationRequiringComplianceASynergyWithAnotherInvestment', label: '1.6 What is the impetus for solving this problem now (i.e. a regulation requiring compliance, a synergy with another investment)?' },
  { name: 'field717DescribeTheProposedTechnologySolutionToTheStatedProblem', label: '1.7 Describe the proposed technology solution to the stated problem.' },
  { name: 'field818IsThisTechnologySolutionPartOfAnActiveGDOTProgram', label: '1.8 Is this technology solution part of an active GDOT program?' },
  { name: 'field918aWhichGDOTProgram', label: '1.8.a Which GDOT program?' },
  { name: 'field1018bDoYouAnticipateNeedingMoreThanA20IncreaseFromCurrentFunding', label: '1.8.b Do you anticipate needing more than a 20% increase from current funding?' },
  { name: 'field1118cDoYouAlreadyHaveAFundingSourceIdentified', label: '1.8.c Do you already have a funding source identified?' },
  { name: 'field1219WhichOfYourOfficesPerformanceMetricsasCurrentlyTrackedWithOPMRDoesThisSolutionAlignWith', label: '1.9 Which of your office’s performance metrics (as currently tracked with OPMR) does this solution align with?' },
  { name: 'field13110IsTheSolutionClassifiedAsTransportationTechnologyOrBusinessTechnology', label: '1.10 Is the solution classified as transportation technology or business technology?' },
  { name: 'field1421IsThisTechnologySolutionEnvisionedAsAPilotOrAFullDeployment', label: '2.1 Is this technology solution envisioned as a pilot or a full deployment?' },
  { name: 'field1521aIfThisIsAFullDeploymentDescribeAnyRelevantPastPilotsOrDeploymentsCompletedByGDOTOrPeerAgenciesAndApplicableLessonsLearned', label: '2.1.a If this is a full deployment, describe any relevant past pilots or deployments completed by GDOT or peer agencies and applicable lessons learned.' },
  { name: 'field1621bIfThisIsAPilotWhatWouldBeTheScaleOfAFullDeployment', label: '2.1.b If this is a pilot, what would be the scale of a full deployment?' },
  { name: 'field1722WhichTechnologyComponentsDoesTheTechnologySolutionInclude', label: '2.2 Which technology components does the technology solution include?' },
  { name: 'field1822aForEachTechnologyComponentSelectedPleaseDescribeTheComponent', label: '2.2.a For each technology component selected, please describe the component.' },
  { name: 'field1923WhatTypesOfBenefitsWouldThisTechnologyProvide', label: '2.3 What types of benefits would this technology provide?' },
  { name: 'field2024WhoAreThePrimaryBeneficiariesOfThisTechnology', label: '2.4 Who are the primary beneficiaries of this technology?' },
  { name: 'field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology', label: '2.5 What is the estimated upfront capital cost range for this technology?' },
  { name: 'field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology', label: '2.6 What is the estimated annual operations and maintenance cost range for this technology?' },
  { name: 'field2331ForEachComponentIdentifiedInStep2HardwareSoftwareOrSaaSFacilitiesCloudServicesTelecomOtherPleaseDescribeAnswerTheFollowing', label: '3.1 For each component identified in step 2 (Hardware; Software or SaaS; Facilities; Cloud Services; Telecom; Other: please describe), answer the following:' },
  { name: 'field2431aDoesThisComponentNeedToBePurchasedYesNo', label: '3.1.a Does this component need to be purchased? (Yes/No)' },
  { name: 'field2531bIsThereAVendorIdentifiedYesNoScore', label: '3.1.b Is there a vendor identified? (Yes/No) [Score]' },
  { name: 'field2631cCanItBeProcuredThroughTheStatewideContractYesNoScore', label: '3.1.c Can it be procured through the statewide contract? (Yes/No) [Score]' },
  { name: 'field2731dWhoWillOwnTheComponentOpenendedScore', label: '3.1.d Who will own the component? (Open-ended) [Score]' },
  { name: 'field2831eWhoWillOperatemaintainTheComponentOpenendedScore', label: '3.1.e Who will operate/maintain the component? (Open-ended) [Score]' },
  { name: 'field2931fDescribeAnyInternalStakeholdersWhoWillUseOrInteractWithTheComponentOpenended', label: '3.1.f Describe any internal stakeholders who will use or interact with the component. (Open-ended)' },
  { name: 'field3031gDescribeAnyAdditionalExternalStakeholderspartnersThatShouldBeConsideredForTheDeploymentOpenended', label: '3.1.g Describe any additional external stakeholders/partners that should be considered for the deployment. (Open-ended)' },
  { name: 'field3132WhatIsTheEstimatedTimelineForImplementationpotentialStartDateAndOverallDurationAnticipatedFromApprovalThroughToDeployment', label: '3.2 What is the estimated timeline for implementation (potential start date and overall duration anticipated from approval through to deployment)?' },
  { name: 'field3233WouldInternalOrExternalProcessesNeedToChangeFromCurrentPracticesToUseThisTechnologySuccessfullyScore', label: '3.3 Would internal or external processes need to change from current practices to use this technology successfully? [Score]' },
  { name: 'field3333aIfYesHowSignificantWouldTheChangeBeScore', label: '3.3.a If yes, how significant would the change be? [Score]' },
  { name: 'field3434DoesThisTechnologySolutionAdhereToFHWAUSDOTStandardsAndGuidanceScore', label: '3.4 Does this technology solution adhere to FHWA/USDOT standards and guidance? [Score]' },
  { name: 'field3535IfFederalFundingIsRequiredAreAllComponentsCompliantWithTheBuildAmericaBuyAmericaRequirementsScore', label: '3.5 If federal funding is required, are all components compliant with the Build America, Buy America requirements? [Score]' },
  { name: 'field3636HaveYouConsultedWithLegalToIdentifyPotentialLegalRisksScore', label: '3.6 Have you consulted with legal to identify potential legal risks? [Score]' },
  { name: 'field3736aIfYesWhatRisksHaveBeenIdentified', label: '3.6.a If yes, what risks have been identified?' },
  { name: 'field3837DescribeHowThisTechnologySolutionAlignsWithGDOTITsStrategicPlanScore', label: '3.7 Describe how this technology solution aligns with GDOT IT’s Strategic Plan. [Score]' },
  { name: 'field3938DoesTheSolutionUtilizeOpenStandardsAndSupportInteroperabilityWithExistingOrPlannedGDOTSystemsDataPlatformsAndCommunicationNetworksScore', label: '3.8 Does the solution utilize open standards and support interoperability with existing or planned GDOT systems, data platforms, and communication networks? [Score]' },
  { name: 'field4038aIfYesExplainHow', label: '3.8.a If yes, explain how.' },
  { name: 'field4139DoesThisSolutionRelyOnAProprietaryVendorPlatformOrDataStructureScore', label: '3.9 Does this solution rely on a proprietary vendor, platform, or data structure? [Score]' },
  { name: 'field4239aIfYesExplainHowYouDecidedOnThisSelectionAndWhyOtherOptionsAreNotViable', label: '3.9.a If yes, explain how you decided on this selection and why other options are not viable.' },
  { name: 'field43310DoesThisTechnologyGenerateOrRelyOnDataAnswerTypeYesNo', label: '3.10 Does this technology generate or rely on data? Answer Type: Yes/No' },
  { name: 'field44310aIsTheVolumeOfDataManageableWithinGDOTsExistingDataStorageScore', label: '3.10.a Is the volume of data manageable within GDOT’s existing data storage? [Score]' },
  { name: 'field45310bHasDataOwnershipBeenEstablishedScore', label: '3.10.b Has data ownership been established? [Score]' },
  { name: 'field46310cAreTheNecessaryDataGovernanceStructuresInPlaceScore', label: '3.10.c Are the necessary data governance structures in place? [Score]' },
  { name: 'field47310ciIfNoIsThereAPlanToEstablishTheseGovernanceStandardsScore', label: '3.10.c.i If no, is there a plan to establish these governance standards? [Score]' },
  { name: 'field48311AreThereAlreadyCybersecurityMeasuresThatWouldProtectTheSystemsDataAndInfrastructureInvestmentsScore', label: '3.11 Are there already cybersecurity measures that would protect the systems, data and infrastructure investments? [Score]' },
  { name: 'field49311aIfNoIsThereAPlanToExpandCybersecurityForThisDeploymentScore', label: '3.11.a If no, is there a plan to expand cybersecurity for this deployment? [Score]' },
  { name: 'field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore', label: '3.12 Which of GDOT’s goals does this solution align with? [Score]' },
  { name: 'field51313WhichOfGDOTsPrioritiesFromTheStatewideStrategicTransportationPlanSSTPSWTPDoesTheSolutionAlignWithScore', label: '3.13 Which of GDOT’s priorities from the Statewide Strategic Transportation Plan (SSTP/SWTP) does the solution align with? [Score]' },
  { name: 'field52314WhichOfTheFollowingFocusAreasFromTheStatewideStrategicTransportationPlanSSTPSWTPDoesThisSolutionBestAlignWithScore', label: '3.14 Which of the following focus areas from the Statewide Strategic Transportation Plan (SSTP/SWTP) does this solution best align with? [Score]' },
  { name: 'field53315BeyondTheMeasuresCurrentlyBeingAssessedForYourOfficeasAnsweredInQuestionXXAreThereAnyAdditionalPerformanceMeasuresThatWillBeTrackedForThisDeploymentieOtherOfficesPerformanceMetricsOrNewPerformanceMetrics', label: '3.15 Beyond the measures currently being assessed for your office (as answered in question XX), are there any additional performance measures that will be tracked for this deployment (i.e. other office’s performance metrics or new performance metrics)?' },
  { name: 'field54316CanABaselineBeEstablishedToMeasurePerformanceBeforeAndAfterImplementationScore', label: '3.16 Can a baseline be established to measure performance before and after implementation? [Score]' },
  { name: 'field55317IfThisIsAPilotWouldThePerformanceMetricsChangeIfwhenTheTechnologySolutionIsScaledToFullDeployment', label: '3.17 If this is a pilot, would the performance metrics change if/when the technology solution is scaled to full deployment?' },
  { name: 'field56317aIfYesExplainHowTheMetricsWouldChangeBetweenThePilotAndFullDeployment', label: '3.17.a If yes, explain how the metrics would change between the pilot and full deployment.' },
  { name: 'field57318WillTheTechnologySolutionRequireAdditionalStaffSupportScore', label: '3.18 Will the technology solution require additional staff support? [Score]' },
  { name: 'field58318aHowManyAdditionalStaffDoYouThinkWillBeNeeded', label: '3.18.a How many additional staff do you think will be needed?' },
  { name: 'field59318bIsThisAdditionalSupportEnvisionedToBeGDOTStaffOrExternalConsultantSupportScore', label: '3.18.b Is this additional support envisioned to be GDOT staff or external consultant support? [Score]' },
  { name: 'field60318cAreTheNewPositionsHighlySpecializedWithSpecificCertificationsScore', label: '3.18.c Are the new position(s) highly specialized with specific certifications? [Score]' },
  { name: 'field61319DoesGDOTHaveTheKnowledgeAndTrainingNeededToManageThisTechnologyTodayScore', label: '3.19 Does GDOT have the knowledge and training needed to manage this technology today? [Score]' },
  { name: 'field62319aIfNoWhatTypesOfTrainingOrUpskillingWouldBeRequiredAndInWhatFormat', label: '3.19.a If no, what types of training or upskilling would be required, and in what format?' },
  { name: 'field63320WouldInternalRolesNeedToChangeFromCurrentRolesresponsibilitiesToUseThisTechnologySuccessfullyScore', label: '3.20 Would internal roles need to change from current roles/responsibilities to use this technology successfully? [Score]' },
  { name: 'field64320aIfYesHowSignificantWouldTheChangeBeScore', label: '3.20.a If yes, how significant would the change be? [Score]' },
  { name: 'field65321DoesThisTechnologySolutionLeverageExistingSystemsDataAndorOtherInvestmentsScore', label: '3.21 Does this technology solution leverage existing systems, data and/or other investments? [Score]' },
  { name: 'field66321aIfYesListTheCurrentSystemsDataAndorInvestmentThatCanBeLeveragedAndWhereTheseAreCurrentlyOwnedmaintainedusedScore', label: '3.21.a If yes, list the current systems, data and/or investment that can be leveraged and where these are currently owned/maintained/used. [Score]' },
  { name: 'field67322CanThisTechnologySolutionBenefitMultipleOfficesScore', label: '3.22 Can this technology solution benefit multiple offices? [Score]' },
  { name: 'field68322aIfYesListWhichOfficesItBenefitsAndHow', label: '3.22.a If yes, list which offices it benefits and how.' },
  { name: 'field69323DoesThisSolutionSupportOtherTechnologiesOrProgramsThatGDOTHasAlreadyInvestedInScore', label: '3.23 Does this solution support other technologies or programs that GDOT has already invested in? [Score]' },
  { name: 'field70323aIfYesExplainHow', label: '3.23.a If yes, explain how.' },
  { name: 'field71324WhatLongtermCapabilitiesCouldThisTechnologyInvestmentEnableAcrossGDOT', label: '3.24 What long-term capabilities could this technology investment enable across GDOT?' },
  { name: 'field72325DoesThisTechnologyEnableOrSupportAnAlternativeDeliveryModelScore', label: '3.25 Does this technology enable or support an alternative delivery model? [Score]' },
  { name: 'field73325aIfYesWhichDeliveryModelsDoesThisTechnologySupportOrEnable', label: '3.25.a If yes, which delivery model(s) does this technology support or enable?' },
  { name: 'field74326IsThereAnOpportunityForThisInitiativeToGenerateRevenueToOffsetProgramCostsScore', label: '3.26 Is there an opportunity for this initiative to generate revenue to offset program costs? [Score]' },
  { name: 'field75326aIfYesBrieflyDescribeTheRevenueOpportunityAndTheAssociatedBusinessModelForRevenueGeneration', label: '3.26.a If yes, briefly describe the revenue opportunity and the associated business model for revenue generation.' },
  { name: 'field76327CouldThisQualifyForGrantsOrExternalFundingScore', label: '3.27 Could this qualify for grants or external funding? [Score]' },
  { name: 'field77327aIfYesWhichOpportunitiesHaveBeenIdentifiedScore', label: '3.27.a If yes, which opportunities have been identified? [Score]' },
  { name: 'field78328DevelopARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To327', label: '3.28 Develop a risk and mitigation register for this technology solution based on the findings from 3.1 to 3.27. Answer Type: Table to be filled out / samples to be provided' },
];

const sections: Section[] = [
  { title: 'Request', start: 1, end: 14, columnPrefix: '1' },
];





const yesNoIndexes = new Set([4, 12, 16, 29, 30, 31, 36, 37, 38, 39, 41, 42, 45, 47, 49, 50, 51, 52, 53, 54, 57, 58, 60, 62, 65, 66, 68, 70, 72, 74, 76, 80]);
const numberIndexes = new Set([23, 24, 63]);
const multiChoiceIndexes = new Set([7, 14, 15, 18, 20, 21, 27, 56, 73]);
const choiceIndexes = new Set([9, 16, 24, 69]);
const longTextIndexes = new Set([3, 5, 6, 8, 10, 11, 13, 17, 19, 22, 25, 26, 28, 34, 35, 43, 44, 46, 48, 55, 59, 61, 67, 71, 75, 77, 78, 79]);

const optionBank: Record<string, string[]> = {
  yesNo: ['Yes', 'No'],
  yesNoUnsure: ['Yes', 'No', 'Unsure'],
  transportationClass: ['Transportation Technology', 'Business Technology', 'Unsure'],
  deployment: ['Pilot', 'Full Deployment'],
  scale: ['Same location only', 'Corridor-wide', 'District-wide', 'Statewide', 'Multi-agency', 'Nationally interoperable', 'Not intended to scale'],
  components: ['Hardware', 'Software or SaaS', 'Facilities', 'Cloud Services', 'Telecom', 'Staffing', 'Other'],
  benefits: ['Safety Improvements', 'Travel Time Savings & Reliability', 'Vehicle Operational Cost Savings', 'Transit Improvements', 'Customer Experience Improvements', 'Internal Efficiency / GDOT Time Savings', 'Internal Capacity Enhancements', 'Reduced Lifecycle & Maintenance Costs', 'System Functionality Improvements', 'Sustainability Benefits', 'Resilience Benefits', 'Social Benefits', 'Other'],
  beneficiaries: ['Drivers / Commuters', 'Freight / Logistics', 'Contractors / Construction Workers', 'Material Suppliers', 'Public Transit Users', 'Bicyclists / Pedestrians', 'Businesses', 'Other'],
  capitalCost: ['$2 Million or Less', 'More Than $2 Million'],
  operationsCost: ['$100,000 or Less', 'More Than $100,000'],
  significance: ['Minimal', 'Moderate', 'Significant'],
  goals: ['Streamline Processes and improve access to opportunities for small businesses.', 'Utilize Performance-based Management, Innovation, & P3 to deliver GDOT\'s mission responsibly and more efficiently.', 'Provide Multimodal Transportation Development & infrastructure innovation throughout Georgia.', 'Put Georgians\' Safety First through innovation & technology.'],
  priorities: ['Expand Georgia’s Role as a World-Renowned Hub for Global Commerce', 'Develop a Skilled Workforce', 'Ensure Taxpayers Can Easily Navigate Government Interfaces', 'Maximize Taxpayer Value with Conservative Budgeting', 'Expand Public-Private Partnerships and Leverage Technology', 'Increase Rural Broadband Access', 'Deploy Regional Strike Teams', 'Improve Transportation Safety and Security'],
  focusAreas: ['Statewide Freight and Logistics', 'Statewide', 'Metro Atlanta', 'Emerging Metro', 'Rural', 'Workforce'],
  deliveryModels: ['Design-Build', 'Construction Manager / General Contractor (CMGC)', 'Public-Private Partnership (P3)', 'Performance-Based Contracting', 'Availability Payment Model', 'Operations and Maintenance Concession', 'Other'],
};

const isYesNoQuestion = (number: number, label: string): boolean => {
  const normalizedLabel = label.toLowerCase();
  const asksBinaryQuestion = /^(\d+(?:\.\d+)*\.?[a-z]?\s+)?(is|are|can|does|do|would|will|have|has|could)\b/.test(normalizedLabel);
  return yesNoIndexes.has(number) || /\byes\s*\/\s*no\b|answer type:\s*yes\s*\/\s*no/i.test(label) || (normalizedLabel.includes('[score]') && asksBinaryQuestion);
};

const getQuestionType = (number: number, label = ''): QuestionType => {
  if (isYesNoQuestion(number, label)) return 'yes-no';
  if (numberIndexes.has(number)) return 'number';
  if (multiChoiceIndexes.has(number)) return 'multi-choice';
  if (choiceIndexes.has(number)) return 'choice';
  if (longTextIndexes.has(number)) return 'multiline';
  return 'text';
};

const getQuestionOptions = (number: number, label = ''): string[] | undefined => {
  const questionCode = label.split(' ')[0];
  if (questionCode === '1.8.b') return optionBank.yesNoUnsure;
  if (questionCode === '1.10') return optionBank.transportationClass;
  if (questionCode === '2.1') return optionBank.deployment;
  if (questionCode === '2.1.b') return optionBank.scale;
  if (questionCode === '2.2') return optionBank.components;
  if (questionCode === '2.3') return optionBank.benefits;
  if (questionCode === '2.4') return optionBank.beneficiaries;
  if (questionCode === '2.5') return optionBank.capitalCost;
  if (questionCode === '2.6') return optionBank.operationsCost;
  if (questionCode === '3.3.a' || questionCode === '3.20.a') return optionBank.significance;
  if (questionCode === '3.12') return optionBank.goals;
  if (questionCode === '3.13') return optionBank.priorities;
  if (questionCode === '3.14') return optionBank.focusAreas;
  if (questionCode === '3.25.a') return optionBank.deliveryModels;
  if (getQuestionType(number, label) === 'yes-no') return optionBank.yesNo;
  return undefined;
};

const getColumnLabel = (_number: number, label: string): string => label;

const questions: Question[] = questionDefinitions.slice(0, 14).map((definition: { name: keyof DecisionFrameworkQuestions; label: string }, index: number) => {
  const number = index + 1;
  const options = getQuestionOptions(number, definition.label);
  const detectedType = getQuestionType(number, definition.label);
  const type = options ? (options.length > 3 ? 'multi-choice' : 'choice') : (detectedType === 'choice' || detectedType === 'multi-choice' ? 'text' : detectedType);
  return { name: String(definition.name), label: definition.label, columnLabel: getColumnLabel(number, definition.label), number, type, required: number <= 7, options };
});

const answerFieldAliases: Partial<Record<keyof DecisionFrameworkQuestions, string[]>> = {
  field213WhatIsTheTransportationProblemYouAreTryingToSolve: ['whatIsTheTransportationProblemYouAreTryingToSolve'],
  field717DescribeTheProposedTechnologySolutionToTheStatedProblem: ['describeTheProposedTechnologySolutionToTheStatedProblem'],
  field13110IsTheSolutionClassifiedAsTransportationTechnologyOrBusinessTechnology: ['isTheSolutionClassifiedAsATransportationTechnologyOrABusinessTechnology'],
  field1722WhichTechnologyComponentsDoesTheTechnologySolutionInclude: ['whichTechnologyComponentsDoesTheTechnologySolutionInclude', 'step3WhichTechnologyComponentsDoesThisSolutionInclude'],
  field1923WhatTypesOfBenefitsWouldThisTechnologyProvide: ['whatTypesOfBenefitsWouldThisTechnologyProvide'],
  field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore: ['whichOfGDOTsGoalsDoesThisSolutionAlignWith'],
  field78328DevelopARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To327: ['developARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To321'],
};

const emptyFormData: FormData = questions.reduce((accumulator: FormData, question: Question) => ({ ...accumulator, [question.name]: '' }), {});



const getStorageKey = (email: string): string => `decision-framework-questionnaire-wizard-${email.trim().toLowerCase() || 'unknown'}`;

export default function SubmitPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useUser();
  const { data: records = [], isLoading, isFetching, refetch } = useDecisionFrameworkQuestionsList({ orderBy: ['id desc'] });
  const { data: blueprintQuestionRecords = [], isLoading: isQuestionBankLoading } = useBlueprintQuestionsList({ orderBy: ['questionID asc'] });
  const [formData, setFormData] = useState<FormData>(emptyFormData);
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [selectedRecordId, setSelectedRecordId] = useState('none');
  const [skipLatestAutoLoad, setSkipLatestAutoLoad] = useState(false);
  const [isNewSubmission, setIsNewSubmission] = useState(false);
  const [createdItemId, setCreatedItemId] = useState<string | undefined>();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingDocuments, setIsUploadingDocuments] = useState(false);
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedSharePointDocument[]>([]);
  const [pendingSupportingDocuments, setPendingSupportingDocuments] = useState<File[]>([]);
  const submissionSaveInProgress = useRef(false);
  const userEmail = user?.userPrincipalName ?? '';
  const isReview = activeSectionIndex === sections.length;
  const localItemIdKey = `${getStorageKey(userEmail)}-sharepoint-item-id`;

  const sortedRecords = useMemo(() => [...records].sort((first: DecisionFrameworkQuestions, second: DecisionFrameworkQuestions) => {
    return Number(second.id ?? 0) - Number(first.id ?? 0);
  }), [records]);
  const latestRecord = sortedRecords[0];

  const liveQuestionCount = useMemo(() => blueprintQuestionRecords.filter((record: BlueprintQuestions) => record.questionID?.trim() && record.questionDescription?.trim()).length, [blueprintQuestionRecords]);
  const answeredCount = useMemo(() => questions.filter((question: Question) => formData[question.name].trim().length > 0).length, [formData]);
  const currentSection = sections[activeSectionIndex];

  const currentQuestions = useMemo(() => currentSection ? questions.filter((question: Question) => question.number >= currentSection.start && question.number <= currentSection.end) : [], [currentSection]);
  const progressValue = Math.round((answeredCount / questions.length) * 100);

  const handleSupportingDocumentsChange = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) return;

    setPendingSupportingDocuments((current: File[]) => {
      const existingKeys = new Set(current.map((file: File) => `${file.name}-${file.size}-${file.lastModified}`));
      return [...current, ...files.filter((file: File) => !existingKeys.has(`${file.name}-${file.size}-${file.lastModified}`))];
    });
    setIsUploadingDocuments(true);
    let uploadedCount = 0;
    try {
      for (const file of files) {
        try {
          const uploaded = await uploadDocumentToKnowledgeLibrary(file);
          setUploadedDocuments((current) => [...current, uploaded]);
          uploadedCount += 1;
        } catch (error: unknown) {
          toast.error(`${file.name}: ${error instanceof Error ? error.message : 'Upload failed.'}`);
        }
      }
      if (uploadedCount > 0) {
        toast.success(`${uploadedCount} document${uploadedCount === 1 ? '' : 's'} uploaded to SharePoint.`);
      }
    } finally {
      setIsUploadingDocuments(false);
      input.value = '';
    }
  };

  const saveLocalDraft = useCallback((nextData: FormData = formData, itemId: string | undefined = createdItemId): void => {
    localStorage.setItem(getStorageKey(userEmail), JSON.stringify(nextData));
    if (itemId) localStorage.setItem(localItemIdKey, itemId);
    else localStorage.removeItem(localItemIdKey);
  }, [createdItemId, formData, localItemIdKey, userEmail]);

  const getRawSharePointFieldName = (question: Question): string | undefined => {
    if (question.name === 'title') return 'Title';
    const rawFieldNumber = question.number - 1;
    return rawFieldNumber > 0 ? `field_${rawFieldNumber}` : undefined;
  };

  const getNormalizedAnswerValue = (value: unknown): string => {
    if (value == null) return '';
    if (Array.isArray(value)) return value.filter((item: unknown) => item != null && String(item).trim().length > 0).map((item: unknown) => String(item).trim()).join('; ');
    if (typeof value === 'object') {
      const objectValue = value as Record<string, unknown>;
      const displayValue = objectValue.Value ?? objectValue.value ?? objectValue.Title ?? objectValue.DisplayName ?? objectValue.Email;
      return displayValue == null ? '' : String(displayValue);
    }
    return String(value);
  };

  const findFirstAnswerValue = (recordValues: Record<string, unknown>, fieldNames: string[]): string => {
    for (const fieldName of fieldNames) {
      const normalizedValue = getNormalizedAnswerValue(recordValues[fieldName]);
      if (normalizedValue.trim().length > 0) return normalizedValue;
    }
    return '';
  };

  const mapRecordToFormData = (record: DecisionFrameworkQuestions): FormData => questions.reduce((accumulator: FormData, question: Question) => {
    const recordValues = record as unknown as Record<string, unknown>;
    const rawFieldName = getRawSharePointFieldName(question);
    const aliasFields = answerFieldAliases[question.name as keyof DecisionFrameworkQuestions] ?? [];
    const candidateFields = [question.name, rawFieldName, ...aliasFields].filter((fieldName: string | undefined): fieldName is string => Boolean(fieldName));
    return { ...accumulator, [question.name]: findFirstAnswerValue(recordValues, candidateFields) };
  }, { ...emptyFormData });

  useEffect(() => {
    const shouldStartNewSubmission = sessionStorage.getItem('clearNewSubmission') === 'true';
    if (!shouldStartNewSubmission) return;

    setSkipLatestAutoLoad(true);
    setIsNewSubmission(true);
    setSelectedRecordId('none');
    setCreatedItemId(undefined);

    if (!latestRecord) {
      setFormData(emptyFormData);
      saveLocalDraft(emptyFormData, undefined);
      return;
    }

    const populatedData = mapRecordToFormData(latestRecord);
    const newSubmissionData = questions.reduce<FormData>((nextData, question) => {
      nextData[question.name] = question.number >= 15 ? populatedData[question.name] ?? '' : '';
      return nextData;
    }, {});

    setFormData(newSubmissionData);
    saveLocalDraft(newSubmissionData, undefined);
    sessionStorage.removeItem('clearNewSubmission');
  }, [latestRecord, saveLocalDraft]);

  useEffect(() => {
    const handleSectionSelected = (event: Event): void => {
      const customEvent = event as CustomEvent<{ sectionIndex?: number; subsectionStart?: number }>;
      const nextSectionIndex = customEvent.detail?.sectionIndex;
      const subsectionStart = customEvent.detail?.subsectionStart;
      if (typeof nextSectionIndex !== 'number' || nextSectionIndex < 0 || nextSectionIndex >= sections.length) return;
      setActiveSectionIndex(nextSectionIndex);
      window.requestAnimationFrame(() => {
        const targetId = typeof subsectionStart === 'number' ? `submission-subsection-${subsectionStart}` : 'submission-form-card';
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    };

    window.addEventListener('submit-section-selected', handleSectionSelected);
    return () => window.removeEventListener('submit-section-selected', handleSectionSelected);
  }, []);

  useEffect(() => {
    const storedSubsectionTarget = sessionStorage.getItem('submitSubsectionTarget');
    if (!storedSubsectionTarget) return;
    sessionStorage.removeItem('submitSubsectionTarget');
    const subsectionStart = Number(storedSubsectionTarget);
    if (!Number.isFinite(subsectionStart)) return;
    setActiveSectionIndex(2);
    window.requestAnimationFrame(() => {
      document.getElementById(`submission-subsection-${subsectionStart}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const handleFieldChange = (name: string, value: string): void => {
    setFormData((current: FormData) => {
      const nextData = { ...current, [name]: value };
      return nextData;
    });
  };



  const validateCurrentSection = (): boolean => {
    const missingQuestions = currentQuestions.filter((question: Question) => question.required && formData[question.name].trim().length === 0);
    if (missingQuestions.length > 0) {
      toast.error(`Complete ${missingQuestions.length} required question${missingQuestions.length === 1 ? '' : 's'} before continuing.`);
      return false;
    }
    return true;
  };

  const goNext = (): void => {
    if (!validateCurrentSection()) return;
    saveLocalDraft();
    setActiveSectionIndex((current: number) => Math.min(current + 1, sections.length));
    toast.success('Progress saved.');
  };

  const goPrevious = (): void => {
    saveLocalDraft();
    setActiveSectionIndex((current: number) => Math.max(current - 1, 0));
  };

  const handleSelectedRecordChange = (recordId: string): void => {
    setIsNewSubmission(false);
    setSkipLatestAutoLoad(recordId === 'none');
    setSelectedRecordId(recordId);
    if (recordId === 'none') {
      setFormData(emptyFormData);
      setCreatedItemId(undefined);
      saveLocalDraft(emptyFormData, undefined);
      return;
    }
    const selectedRecord = sortedRecords.find((record: DecisionFrameworkQuestions) => String(record.id) === recordId);
    if (!selectedRecord) {
      toast.error('Selected record could not be found.');
      return;
    }
    const nextData = mapRecordToFormData(selectedRecord);
    setFormData(nextData);
    const itemId = String(selectedRecord.id);
    saveLocalDraft(nextData, itemId);
    setCreatedItemId(itemId);
    toast.success('Saved answers loaded.');
  };


  const handleClearSelectedRecord = (): void => {
    setSkipLatestAutoLoad(true);
    setIsNewSubmission(true);
    setSelectedRecordId('none');
    setCreatedItemId(undefined);
    const populatedData = latestRecord ? mapRecordToFormData(latestRecord) : { ...emptyFormData };
    const newSubmissionData = questions.reduce<FormData>((nextData, question) => {
      nextData[question.name] = question.number >= 15 ? populatedData[question.name] ?? '' : '';
      return nextData;
    }, {});
    setFormData(newSubmissionData);
    saveLocalDraft(newSubmissionData, undefined);
    toast.info('New submission started. Request answers are manual; remaining answers are loaded from SharePoint.');
  };


  const handleRefresh = async (): Promise<void> => {
    setSkipLatestAutoLoad(false);
    setIsRefreshing(true);
    try {
      const result = await refetch();
      const latestRecord = [...(result.data ?? [])].sort((first: DecisionFrameworkQuestions, second: DecisionFrameworkQuestions) => {
        return Number(second.id ?? 0) - Number(first.id ?? 0);
      })[0];
      if (!latestRecord) {
        setFormData(emptyFormData);
        toast.info('No saved records were found.');
        return;
      }
      const nextData = mapRecordToFormData(latestRecord);
      if (isNewSubmission) {
        setFormData((current: FormData) => questions.reduce<FormData>((merged, question) => {
          merged[question.name] = question.number <= 14
            ? current[question.name]
            : nextData[question.name];
          return merged;
        }, {}));
        toast.success('SharePoint answers refreshed. Request answers were preserved.');
        return;
      }
      setFormData(nextData);
      const itemId = String(latestRecord.id);
      saveLocalDraft(nextData, itemId);
      setCreatedItemId(itemId);
      setSelectedRecordId(itemId);
      toast.success('Latest saved answers loaded.');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Could not refresh records.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const createSharePointFormData = (): Record<string, string> => questions.reduce((record: Record<string, string>, question: Question) => {
    record[question.name] = formData[question.name]?.trim() ?? '';
    return record;
  }, {});

  const refreshSavedAssessments = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: ['decisionFrameworkQuestions-list'] });
    await refetch();
  };

  const createSubmitInput = (): SharePointSubmissionAnswersInput => ({
    submissionId: `decision-framework-${Date.now()}`,
    existingItemId: createdItemId ?? (selectedRecordId === 'none' ? undefined : selectedRecordId),
    submittedAt: new Date().toISOString(),
    submitterName: user?.fullName || 'User',
    submitterEmail: userEmail,
    title: formData.title?.trim() || 'Decision Framework Questionnaire',
    status: 'Submitted',
    formData: createSharePointFormData(),
    emailID: userEmail,
    resolvedAnswers: {},
  });

  const handleCreateSharePoint = async (): Promise<void> => {
    if (submissionSaveInProgress.current) return;
    if (!userEmail) {
      toast.error('Could not create because your user email is unavailable.');
      return;
    }

    submissionSaveInProgress.current = true;
    setIsSubmitting(true);
    try {
      const result = await saveSubmissionAnswersToSharePoint(createSubmitInput());
      if (!result.itemId) throw new Error('SharePoint saved the assessment without returning an item ID.');
      await refreshSavedAssessments();
      setCreatedItemId(result.itemId);
      setSelectedRecordId(result.itemId);
      setSkipLatestAutoLoad(true);
      saveLocalDraft(formData, result.itemId);
      toast.success(result.operation === 'created' ? 'Assessment created in SharePoint.' : 'Assessment updated in SharePoint.');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Could not create assessment in SharePoint.');
    } finally {
      submissionSaveInProgress.current = false;
      setIsSubmitting(false);
    }
  };

  const handleUpdateSharePoint = async (): Promise<void> => {
    if (submissionSaveInProgress.current) return;
    if (selectedRecordId === 'none') {
      toast.error('Select a saved SharePoint record before updating.');
      return;
    }

    submissionSaveInProgress.current = true;
    setIsSubmitting(true);
    try {
      const result = await saveSubmissionAnswersToSharePoint({ ...createSubmitInput(), existingItemId: selectedRecordId });
      if (!result.itemId) throw new Error('SharePoint updated the assessment without returning an item ID.');
      await refreshSavedAssessments();
      setCreatedItemId(result.itemId);
      setSelectedRecordId(result.itemId);
      saveLocalDraft(formData, result.itemId);
      toast.success('Assessment updated in SharePoint.');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Could not update assessment in SharePoint.');
    } finally {
      submissionSaveInProgress.current = false;
      setIsSubmitting(false);
    }
  };

  const escapeHtml = (value: string): string => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const handleDownloadReport = async (): Promise<void> => {
    if (answeredCount === 0) {
      toast.info('Load or enter answers before downloading the report.');
      return;
    }

    try {
      const response = await fetch('http://127.0.0.1:8000/api/reports/synopsis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title?.trim() || 'GDOT Technology Assessment',
          submission_id: selectedRecordId !== 'none' ? selectedRecordId : 'draft',
          record: formData,
          questionLabels: Object.fromEntries(questions.map((question: Question) => [question.name, question.label])),
        }),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.detail || 'Could not generate the Synopsis Report.');
      }
      const blob = await response.blob();
      const disposition = response.headers.get('Content-Disposition') ?? '';
      const nameMatch = disposition.match(/filename="([^"]+)"/);
      const fileName = nameMatch?.[1] || 'synopsis-report.docx';
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success('Synopsis Report downloaded from the Word template.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not generate the Synopsis Report.');
    }
  };

  const handleLegacyAssessmentReport = async (): Promise<void> => {
    if (answeredCount === 0) {
      toast.info('Load or enter answers before downloading the report.');
      return;
    }

    const generatedDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const useCaseName = formData.title?.trim() || 'GDOT Technology Assessment';
    const parseBudgetValue = (value: string): number => {
      if (!value) return 0;
      const normalized = value.toLowerCase();
      if (normalized.includes('more than $2 million')) return 2500000;
      if (normalized.includes('$2 million or less')) return 2000000;
      if (normalized.includes('more than $100,000')) return 150000;
      if (normalized.includes('$100,000 or less')) return 100000;
      const parsed = Number(value.replace(/[^0-9.]/g, ''));
      return Number.isFinite(parsed) ? parsed : 0;
    };
    const formatCurrency = (value: number): string => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
    const capitalCost = parseBudgetValue(formData.field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology ?? '');
    const annualOperationsCost = parseBudgetValue(formData.field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology ?? '');
    const budgetNeeded = capitalCost + annualOperationsCost;
    const selectedBenefits = (formData.field1923WhatTypesOfBenefitsWouldThisTechnologyProvide ?? '').split(/;|,/).filter((item: string) => item.trim().length > 0);
    const projectedBenefits = selectedBenefits.length * 250000;
    const netBenefit = projectedBenefits - budgetNeeded;
    const roi = budgetNeeded > 0 && projectedBenefits > 0 ? ((projectedBenefits / budgetNeeded - 1) * 100) : null;
    const lifecycleCost = budgetNeeded + annualOperationsCost * 5;
    const deploymentType = formData.field1421IsThisTechnologySolutionEnvisionedAsAPilotOrAFullDeployment?.trim() || 'Not specified';
    const technologyClass = formData.field13110IsTheSolutionClassifiedAsTransportationTechnologyOrBusinessTechnology?.trim() || 'Not specified';
    const strategicGoals = (formData.field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore ?? '').split(/;|,/).filter((item: string) => item.trim().length > 0);
    const gdotsPriorities = (formData.field51313WhichOfGDOTsPrioritiesFromTheStatewideStrategicTransportationPlanSSTPSWTPDoesTheSolutionAlignWithScore ?? '').split(/;|,/).filter((item: string) => item.trim().length > 0);
    const readinessAnswers = [
      formData.field3233WouldInternalOrExternalProcessesNeedToChangeFromCurrentPracticesToUseThisTechnologySuccessfullyScore,
      formData.field3434DoesThisTechnologySolutionAdhereToFHWAUSDOTStandardsAndGuidanceScore,
      formData.field3938DoesTheSolutionUtilizeOpenStandardsAndSupportInteroperabilityWithExistingOrPlannedGDOTSystemsDataPlatformsAndCommunicationNetworksScore,
      formData.field48311AreThereAlreadyCybersecurityMeasuresThatWouldProtectTheSystemsDataAndInfrastructureInvestmentsScore,
      formData.field54316CanABaselineBeEstablishedToMeasurePerformanceBeforeAndAfterImplementationScore,
    ];
    const documentedReadiness = readinessAnswers.filter((value: string | undefined) => value && value.trim().length > 0).length;
    const riskRegisterStatus = formData.field78328DevelopARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To327?.trim() ? 'Documented' : 'Not documented';
    const renderQuestionAnswer = (question: Question): string => {
      const answer = formData[question.name]?.trim();
      if (!answer) return '';
      return `<div class="qa"><p class="question"><strong>${escapeHtml(question.columnLabel)}</strong></p><p class="answer">${escapeHtml(answer)}</p></div>`;
    };
    const renderSection = (section: Section): string => {
      const rows = questions
        .filter((question: Question) => question.number >= section.start && question.number <= section.end)
        .map((question: Question) => renderQuestionAnswer(question))
        .join('');
      return rows ? `<section><h2>${escapeHtml(section.title)}</h2>${rows}</section>` : '';
    };
    const createReportChartImages = (): { barChart: string; pieChart: string; radarChart: string } => {
      const createCanvas = (width: number, height: number): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D | null } => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        return { canvas, context: canvas.getContext('2d') };
      };
      const drawRoundedRect = (context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void => {
        context.beginPath();
        context.moveTo(x + radius, y);
        context.lineTo(x + width - radius, y);
        context.quadraticCurveTo(x + width, y, x + width, y + radius);
        context.lineTo(x + width, y + height - radius);
        context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        context.lineTo(x + radius, y + height);
        context.quadraticCurveTo(x, y + height, x, y + height - radius);
        context.lineTo(x, y + radius);
        context.quadraticCurveTo(x, y, x + radius, y);
        context.closePath();
      };
      const wrapLabel = (context: CanvasRenderingContext2D, label: string, x: number, y: number, maxWidth: number, lineHeight: number): void => {
        const words = label.split(' ');
        let line = '';
        words.forEach((word: string, index: number) => {
          const testLine = line ? `${line} ${word}` : word;
          if (context.measureText(testLine).width > maxWidth && line) {
            context.fillText(line, x, y);
            line = word;
            y += lineHeight;
          } else {
            line = testLine;
          }
          if (index === words.length - 1) context.fillText(line, x, y);
        });
      };
      const answerScore = (value: string | undefined): number => {
        const normalized = (value ?? '').toLowerCase();
        if (!normalized.trim()) return 0;
        if (normalized.includes('yes') || normalized.includes('high') || normalized.includes('complete') || normalized.includes('documented')) return 100;
        if (normalized.includes('partial') || normalized.includes('some') || normalized.includes('moderate')) return 60;
        if (normalized.includes('no') || normalized.includes('low')) return 25;
        return 70;
      };
      const benefitRows = selectedBenefits.length > 0
        ? selectedBenefits.slice(0, 6).map((benefit: string) => ({ label: benefit.trim(), value: 250000, color: '#13784b' }))
        : [{ label: 'No benefit areas selected', value: 1, color: '#cfd8e3' }];
      const alignmentRows = [
        { label: 'GDOT goals selected', value: strategicGoals.length, color: '#045594' },
        { label: 'SSTP/SWTP priorities selected', value: gdotsPriorities.length, color: '#009f94' },
        { label: 'Benefit areas selected', value: selectedBenefits.length, color: '#13784b' },
        { label: 'Readiness controls documented', value: documentedReadiness, color: '#f0b31d' },
      ];
      const readinessRows = [
        { label: 'Process change', value: answerScore(formData.field3233WouldInternalOrExternalProcessesNeedToChangeFromCurrentPracticesToUseThisTechnologySuccessfullyScore), source: formData.field3233WouldInternalOrExternalProcessesNeedToChangeFromCurrentPracticesToUseThisTechnologySuccessfullyScore || 'Blank' },
        { label: 'FHWA/USDOT standards', value: answerScore(formData.field3434DoesThisTechnologySolutionAdhereToFHWAUSDOTStandardsAndGuidanceScore), source: formData.field3434DoesThisTechnologySolutionAdhereToFHWAUSDOTStandardsAndGuidanceScore || 'Blank' },
        { label: 'Interoperability', value: answerScore(formData.field3938DoesTheSolutionUtilizeOpenStandardsAndSupportInteroperabilityWithExistingOrPlannedGDOTSystemsDataPlatformsAndCommunicationNetworksScore), source: formData.field3938DoesTheSolutionUtilizeOpenStandardsAndSupportInteroperabilityWithExistingOrPlannedGDOTSystemsDataPlatformsAndCommunicationNetworksScore || 'Blank' },
        { label: 'Cybersecurity', value: answerScore(formData.field48311AreThereAlreadyCybersecurityMeasuresThatWouldProtectTheSystemsDataAndInfrastructureInvestmentsScore), source: formData.field48311AreThereAlreadyCybersecurityMeasuresThatWouldProtectTheSystemsDataAndInfrastructureInvestmentsScore || 'Blank' },
        { label: 'Performance baseline', value: answerScore(formData.field54316CanABaselineBeEstablishedToMeasurePerformanceBeforeAndAfterImplementationScore), source: formData.field54316CanABaselineBeEstablishedToMeasurePerformanceBeforeAndAfterImplementationScore || 'Blank' },
      ];
      const { canvas: barCanvas, context: barContext } = createCanvas(920, 430);
      const { canvas: pieCanvas, context: pieContext } = createCanvas(680, 430);
      const { canvas: radarCanvas, context: radarContext } = createCanvas(700, 470);
      if (barContext) {
        const maxValue = Math.max(...benefitRows.map((item: { label: string; value: number; color: string }) => item.value), budgetNeeded, 1);
        barContext.fillStyle = '#ffffff';
        barContext.fillRect(0, 0, barCanvas.width, barCanvas.height);
        barContext.fillStyle = '#045594';
        drawRoundedRect(barContext, 22, 18, 876, 394, 18);
        barContext.fill();
        barContext.fillStyle = '#ffffff';
        barContext.font = 'bold 24px Calibri, Arial, sans-serif';
        barContext.fillText('Benefits Linked to Original Submission Answers', 44, 56);
        barContext.font = '14px Calibri, Arial, sans-serif';
        barContext.fillText(`Each selected benefit area contributes to projected benefits; total requested budget is shown as the comparison line (${formatCurrency(budgetNeeded)}).`, 44, 82);
        benefitRows.forEach((item: { label: string; value: number; color: string }, index: number) => {
          const y = 120 + index * 46;
          const width = Math.max(20, (item.value / maxValue) * 430);
          barContext.fillStyle = '#ffffff';
          barContext.font = 'bold 13px Calibri, Arial, sans-serif';
          wrapLabel(barContext, item.label, 44, y + 19, 190, 14);
          barContext.fillStyle = '#dbe8f2';
          drawRoundedRect(barContext, 260, y, 470, 26, 9);
          barContext.fill();
          barContext.fillStyle = item.color;
          drawRoundedRect(barContext, 260, y, width, 26, 9);
          barContext.fill();
          barContext.fillStyle = '#ffffff';
          barContext.font = 'bold 14px Calibri, Arial, sans-serif';
          barContext.fillText(formatCurrency(item.value === 1 ? 0 : item.value), 748, y + 19);
        });
        const budgetX = 260 + Math.min(470, (budgetNeeded / maxValue) * 430);
        barContext.strokeStyle = '#f0b31d';
        barContext.lineWidth = 4;
        barContext.beginPath();
        barContext.moveTo(budgetX, 108);
        barContext.lineTo(budgetX, 386);
        barContext.stroke();
        barContext.fillStyle = '#ffffff';
        barContext.font = 'bold 13px Calibri, Arial, sans-serif';
        barContext.fillText('Requested budget', Math.min(budgetX + 10, 760), 104);
      }
      if (pieContext) {
        const total = Math.max(alignmentRows.reduce((sum: number, item: { label: string; value: number; color: string }) => sum + item.value, 0), 1);
        let startAngle = -Math.PI / 2;
        pieContext.fillStyle = '#ffffff';
        pieContext.fillRect(0, 0, pieCanvas.width, pieCanvas.height);
        pieContext.fillStyle = '#17212b';
        pieContext.font = 'bold 23px Calibri, Arial, sans-serif';
        pieContext.fillText('Portfolio Alignment from Submitted Selections', 24, 44);
        alignmentRows.forEach((item: { label: string; value: number; color: string }) => {
          const endAngle = startAngle + (item.value / total) * Math.PI * 2;
          pieContext.beginPath();
          pieContext.moveTo(196, 230);
          pieContext.arc(196, 230, 118, startAngle, endAngle);
          pieContext.closePath();
          pieContext.fillStyle = item.color;
          pieContext.fill();
          startAngle = endAngle;
        });
        pieContext.fillStyle = '#ffffff';
        pieContext.beginPath();
        pieContext.arc(196, 230, 54, 0, Math.PI * 2);
        pieContext.fill();
        pieContext.fillStyle = '#045594';
        pieContext.font = 'bold 24px Calibri, Arial, sans-serif';
        pieContext.textAlign = 'center';
        pieContext.fillText(`${total}`, 196, 224);
        pieContext.font = '12px Calibri, Arial, sans-serif';
        pieContext.fillText('signals', 196, 242);
        pieContext.textAlign = 'start';
        alignmentRows.forEach((item: { label: string; value: number; color: string }, index: number) => {
          const y = 126 + index * 50;
          pieContext.fillStyle = item.color;
          drawRoundedRect(pieContext, 372, y, 26, 26, 7);
          pieContext.fill();
          pieContext.fillStyle = '#17212b';
          pieContext.font = '16px Calibri, Arial, sans-serif';
          pieContext.fillText(`${item.label}: ${item.value}`, 414, y + 19);
        });
      }
      if (radarContext) {
        const labels = readinessRows.map((item: { label: string; value: number; source: string }) => item.label);
        const centerX = 350;
        const centerY = 250;
        const radius = 126;
        radarContext.fillStyle = '#ffffff';
        radarContext.fillRect(0, 0, radarCanvas.width, radarCanvas.height);
        radarContext.fillStyle = '#17212b';
        radarContext.font = 'bold 23px Calibri, Arial, sans-serif';
        radarContext.fillText('Readiness Score from Original Governance Answers', 24, 44);
        for (let level = 1; level <= 4; level += 1) {
          radarContext.beginPath();
          labels.forEach((_label: string, index: number) => {
            const angle = -Math.PI / 2 + (index / labels.length) * Math.PI * 2;
            const pointRadius = (radius * level) / 4;
            const x = centerX + Math.cos(angle) * pointRadius;
            const y = centerY + Math.sin(angle) * pointRadius;
            if (index === 0) radarContext.moveTo(x, y);
            else radarContext.lineTo(x, y);
          });
          radarContext.closePath();
          radarContext.strokeStyle = '#cfd8e3';
          radarContext.stroke();
        }
        labels.forEach((label: string, index: number) => {
          const angle = -Math.PI / 2 + (index / labels.length) * Math.PI * 2;
          radarContext.beginPath();
          radarContext.moveTo(centerX, centerY);
          radarContext.lineTo(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius);
          radarContext.strokeStyle = '#cfd8e3';
          radarContext.stroke();
          radarContext.fillStyle = '#17212b';
          radarContext.font = '13px Calibri, Arial, sans-serif';
          wrapLabel(radarContext, label, centerX + Math.cos(angle) * (radius + 24) - 42, centerY + Math.sin(angle) * (radius + 24), 88, 13);
        });
        radarContext.beginPath();
        readinessRows.forEach((item: { label: string; value: number; source: string }, index: number) => {
          const angle = -Math.PI / 2 + (index / readinessRows.length) * Math.PI * 2;
          const pointRadius = (item.value / 100) * radius;
          const x = centerX + Math.cos(angle) * pointRadius;
          const y = centerY + Math.sin(angle) * pointRadius;
          if (index === 0) radarContext.moveTo(x, y);
          else radarContext.lineTo(x, y);
        });
        radarContext.closePath();
        radarContext.fillStyle = 'rgba(4, 85, 148, 0.30)';
        radarContext.fill();
        radarContext.strokeStyle = '#045594';
        radarContext.lineWidth = 4;
        radarContext.stroke();
        readinessRows.forEach((item: { label: string; value: number; source: string }, index: number) => {
          const y = 365 + index * 18;
          radarContext.fillStyle = '#17212b';
          radarContext.font = '12px Calibri, Arial, sans-serif';
          radarContext.fillText(`${item.label}: ${item.value}% (${item.source.slice(0, 32)})`, 24, y);
        });
      }
      return {
        barChart: barCanvas.toDataURL('image/png').split(',')[1] ?? '',
        pieChart: pieCanvas.toDataURL('image/png').split(',')[1] ?? '',
        radarChart: radarCanvas.toDataURL('image/png').split(',')[1] ?? '',
      };
    };
    const chartImages = createReportChartImages();
    const kpiSections = `<section class="executive-dashboard"><div class="dashboard-heading"><p class="eyebrow">Executive KPI Dashboard</p><h2>Assessment Performance Snapshot</h2><p class="dashboard-summary">A professional summary of budget, portfolio alignment, and governance readiness indicators calculated from this submission.</p></div><div class="scorecard-grid"><article class="scorecard primary"><p class="scorecard-label">Total Budget</p><p class="scorecard-value">${formatCurrency(budgetNeeded)}</p><p class="scorecard-note">Capital plus annual operations estimate</p></article><article class="scorecard success"><p class="scorecard-label">Projected Benefits</p><p class="scorecard-value">${formatCurrency(projectedBenefits)}</p><p class="scorecard-note">${selectedBenefits.length} selected benefit area${selectedBenefits.length === 1 ? '' : 's'}</p></article><article class="scorecard accent"><p class="scorecard-label">Net Benefit</p><p class="scorecard-value">${formatCurrency(netBenefit)}</p><p class="scorecard-note">Projected value after requested budget</p></article><article class="scorecard neutral"><p class="scorecard-label">ROI</p><p class="scorecard-value">${roi === null ? 'N/A' : `${roi.toFixed(0)}%`}</p><p class="scorecard-note">Return based on submission inputs</p></article></div><div class="dashboard-grid"><article class="panel wide"><div class="panel-header"><div><h3>Budget & Value</h3><p>Financial indicators used for portfolio planning.</p></div><span class="pill">Lifecycle ${formatCurrency(lifecycleCost)}</span></div><table class="kpi"><tr><th>KPI</th><th>Value</th><th>Context</th></tr><tr><td>Total Budget</td><td>${formatCurrency(budgetNeeded)}</td><td>Capital plus annual operations estimate for this submission</td></tr><tr><td>Projected Benefits</td><td>${formatCurrency(projectedBenefits)}</td><td>${selectedBenefits.length} selected benefit area${selectedBenefits.length === 1 ? '' : 's'} at portfolio planning value</td></tr><tr><td>Net Benefit</td><td>${formatCurrency(netBenefit)}</td><td>Projected benefits minus requested budget</td></tr><tr><td>ROI</td><td>${roi === null ? 'Not available' : `${roi.toFixed(0)}%`}</td><td>Return based on this submission’s budget and benefits</td></tr><tr><td>Lifecycle Cost</td><td>${formatCurrency(lifecycleCost)}</td><td>Budget plus five years of annual operations estimate</td></tr></table><img class="chart-image" src="cid:budget-bar-chart" alt="Budget and benefit bar diagram" /></article><article class="panel"><div class="panel-header"><div><h3>Portfolio Fit</h3><p>How the initiative aligns with the transportation technology portfolio.</p></div></div><div class="mini-metrics"><div><span>Portfolio Phase</span><strong>${escapeHtml(deploymentType)}</strong></div><div><span>Technology Class</span><strong>${escapeHtml(technologyClass)}</strong></div><div><span>Strategic Goals</span><strong>${strategicGoals.length}</strong></div><div><span>SSTP/SWTP Priorities</span><strong>${gdotsPriorities.length}</strong></div></div></article><article class="panel"><div class="panel-header"><div><h3>Governance Readiness</h3><p>Coverage across key review controls.</p></div><span class="pill">${documentedReadiness}/5 documented</span></div><table class="kpi compact"><tr><th>KPI</th><th>Value</th></tr><tr><td>Readiness Coverage</td><td>${documentedReadiness}/5</td></tr><tr><td>Risk Register</td><td>${escapeHtml(riskRegisterStatus)}</td></tr><tr><td>Cybersecurity Measures</td><td>${escapeHtml(formData.field48311AreThereAlreadyCybersecurityMeasuresThatWouldProtectTheSystemsDataAndInfrastructureInvestmentsScore || 'Not specified')}</td></tr><tr><td>Performance Baseline</td><td>${escapeHtml(formData.field54316CanABaselineBeEstablishedToMeasurePerformanceBeforeAndAfterImplementationScore || 'Not specified')}</td></tr></table><div class="chart-row"><img class="chart-image-small" src="cid:governance-pie-chart" alt="Governance readiness pie diagram" /><img class="chart-image-small" src="cid:governance-radar-chart" alt="Governance coverage radar diagram" /></div></article></div></section>`;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>GDOT Assessment Report</title><style>body{font-family:Calibri,Arial,sans-serif;color:#17212b;margin:0;background:#f4f7fb;line-height:1.45}.topbar{height:8px;background:#045594}.page{padding:40px 52px}.header{border-bottom:2px solid #045594;margin-bottom:22px;padding-bottom:14px;background:#fff;padding:24px;border-radius:14px}.agency{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#045594;margin:0}.title{font-size:24px;line-height:1.2;margin:8px 0 4px;color:#17212b}.meta{font-size:12px;margin:0;color:#17212b}h2{color:#045594;font-size:18px;margin:24px 0 12px;border-bottom:2px solid #f0b31d;padding-bottom:6px}h3{color:#17212b;font-size:15px;margin:0 0 4px}.qa{border:1px solid #cfd8e3;margin:0 0 10px;padding:12px;background:#fff}.question{margin:0 0 6px;color:#045594}.answer{margin:0;white-space:pre-wrap;color:#17212b}.executive-dashboard{background:#fff;border:1px solid #cfd8e3;border-radius:18px;padding:22px;margin:0 0 24px;box-shadow:0 10px 28px rgba(23,33,43,.08)}.dashboard-heading h2{border:0;margin:2px 0 6px;padding:0;font-size:22px}.eyebrow{margin:0;color:#045594;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}.dashboard-summary{margin:0 0 16px;color:#334155}.scorecard-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:18px 0}.scorecard{border-radius:14px;padding:16px;color:#fff;min-height:94px}.scorecard.primary{background:#045594}.scorecard.success{background:#13784b}.scorecard.accent{background:#f0b31d;color:#17212b}.scorecard.neutral{background:#17212b}.scorecard-label{font-size:11px;text-transform:uppercase;letter-spacing:.08em;margin:0 0 8px;font-weight:700}.scorecard-value{font-size:24px;font-weight:800;margin:0 0 4px}.scorecard-note{font-size:11px;margin:0}.dashboard-grid{display:grid;grid-template-columns:1.15fr .85fr;gap:14px}.panel{border:1px solid #cfd8e3;border-radius:14px;background:#fbfdff;padding:16px}.panel.wide{grid-row:span 2}.panel-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}.panel-header p{margin:0;color:#334155;font-size:12px}.pill{background:#e8f0f7;border:1px solid #cfd8e3;border-radius:999px;color:#045594;font-size:11px;font-weight:700;padding:5px 9px;white-space:nowrap}.mini-metrics{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mini-metrics div{background:#fff;border:1px solid #cfd8e3;border-radius:12px;padding:12px}.mini-metrics span{display:block;color:#334155;font-size:11px;margin-bottom:5px}.mini-metrics strong{display:block;color:#045594;font-size:16px}.kpi{border-collapse:collapse;width:100%;margin:0 0 14px;background:#fff}.kpi th,.kpi td{border:1px solid #cfd8e3;padding:9px;text-align:left;vertical-align:top}.kpi th{background:#e8f0f7;color:#17212b}.kpi td:nth-child(2){font-weight:700;color:#045594}.kpi.compact td:nth-child(2){width:42%}.chart-image{display:block;width:100%;max-width:520px;height:auto;border:1px solid #cfd8e3;border-radius:10px;margin:4px 0 0;background:#fff}.chart-row{display:flex;gap:10px;align-items:flex-start}.chart-image-small{display:block;width:48%;height:auto;border:1px solid #cfd8e3;border-radius:10px;background:#fff}.footer{border-top:1px solid #cfd8e3;margin-top:24px;padding-top:10px;font-size:11px;color:#4b5563}@media print{body{background:#fff}.header,.executive-dashboard{box-shadow:none}section,.qa,.kpi,.panel,.scorecard{page-break-inside:avoid}.scorecard-grid{grid-template-columns:repeat(2,1fr)}.dashboard-grid{grid-template-columns:1fr}}</style></head><body><div class="topbar"></div><main class="page"><div class="header"><p class="agency">Georgia Department of Transportation</p><h1 class="title">${escapeHtml(useCaseName)}</h1><p class="meta">Tech Decision Framework Assessment • Generated ${generatedDate}</p></div>${kpiSections}${sections.map((section: Section) => renderSection(section)).join('')}<p class="footer">Generated automatically from submitted question and answer responses.</p></main></body></html>`;
    const boundary = `----=_NextPart_${Date.now()}`;
    const mhtml = `MIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="${boundary}"; type="text/html"\r\n\r\n--${boundary}\r\nContent-Type: text/html; charset="utf-8"\r\nContent-Location: report.htm\r\n\r\n${html}\r\n--${boundary}\r\nContent-Type: image/png\r\nContent-Transfer-Encoding: base64\r\nContent-ID: <budget-bar-chart>\r\nContent-Location: budget-bar-chart.png\r\n\r\n${chartImages.barChart}\r\n--${boundary}\r\nContent-Type: image/png\r\nContent-Transfer-Encoding: base64\r\nContent-ID: <governance-pie-chart>\r\nContent-Location: governance-pie-chart.png\r\n\r\n${chartImages.pieChart}\r\n--${boundary}\r\nContent-Type: image/png\r\nContent-Transfer-Encoding: base64\r\nContent-ID: <governance-radar-chart>\r\nContent-Location: governance-radar-chart.png\r\n\r\n${chartImages.radarChart}\r\n--${boundary}--`;
    const blob = new Blob([mhtml], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${useCaseName.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()}-assessment.doc`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast.success('Assessment report downloaded.');
  };

  const handleFinalSubmit = async (): Promise<void> => {
    if (submissionSaveInProgress.current) return;
    if (!userEmail) {
      toast.error('Could not submit because your user email is unavailable.');
      return;
    }
    const requestQuestions = questions.filter((question: Question) => question.number >= 1 && question.number <= 14);
    const missingAnswers = requestQuestions.filter((question: Question) => formData[question.name].trim().length === 0);
    if (missingAnswers.length > 0) {
      toast.error(`Complete all 14 Request answers. ${missingAnswers.length} answer${missingAnswers.length === 1 ? '' : 's'} remaining.`);
      return;
    }
    submissionSaveInProgress.current = true;
    setIsSubmitting(true);
    try {
      const result = await saveSubmissionAnswersToSharePoint({ ...createSubmitInput(), status: 'Submitted' });
      if (!result.itemId) throw new Error('SharePoint saved the assessment without returning an item ID.');
      await attachDocumentsToSubmissionList(result.itemId, pendingSupportingDocuments);
      setCreatedItemId(result.itemId);
      setSelectedRecordId(result.itemId);
      setPendingSupportingDocuments([]);
      await refreshSavedAssessments();
      saveLocalDraft(formData, result.itemId);
      toast.success(result.operation === 'created' ? 'Assessment created in SharePoint.' : 'Assessment updated in SharePoint.');
      navigate('/submission-confirmation');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Could not save assessment to SharePoint.');
    } finally {
      submissionSaveInProgress.current = false;
      setIsSubmitting(false);
    }
  };

  const renderQuestion = (question: Question) => {
    const value = formData[question.name] ?? '';
    const selectedValues = value.split(/;#|;|,/).map((item: string) => item.trim()).filter((item: string) => item.length > 0);
    const hasOptionMatch = (option: string): boolean => selectedValues.some((item: string) => item.toLowerCase() === option.toLowerCase()) || value.trim().toLowerCase() === option.toLowerCase();
    const hasMatchedChoice = question.options ? question.options.some((option: string) => hasOptionMatch(option)) : false;
    const handleOptionSelect = (option: string): void => {
      if (question.type === 'multi-choice') {
        const nextValues = hasOptionMatch(option) ? selectedValues.filter((item: string) => item.toLowerCase() !== option.toLowerCase()) : [...selectedValues, option];
        handleFieldChange(question.name, nextValues.join('; '));
        return;
      }
      handleFieldChange(question.name, option);
    };

    return (
      <div key={question.name} className="group rounded-2xl border border-border/75 bg-card text-card-foreground shadow-[0_8px_24px_-22px_rgba(15,35,55,0.45)] transition-shadow duration-200 hover:shadow-md">
        <div className="border-b border-border/60 bg-muted/25 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="flex h-9 min-w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 px-2 text-xs font-bold leading-none text-primary ring-1 ring-primary/10">{question.columnLabel.split(' ')[0]}</span>
              <Label htmlFor={question.name} className="block min-w-0 flex-1 whitespace-normal break-words pt-1 text-[15px] font-semibold leading-6 text-card-foreground sm:text-base">
                {question.columnLabel.replace(question.columnLabel.split(' ')[0], '').trim()}
              </Label>
            </div>
            {question.required ? <Badge variant="secondary" className="w-fit shrink-0 self-start rounded-full bg-accent/20 px-2.5 text-[11px] font-semibold text-amber-900">Required</Badge> : null}
          </div>
        </div>
        <div className="space-y-3 bg-card p-4 sm:p-5">
          {question.options ? (
            <div className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                {question.options.filter((option: string) => option.length > 0).map((option: string) => {
                  const isSelected = hasOptionMatch(option);
                  return (
                    <Button
                      key={option}
                      type="button"
                      variant={isSelected ? 'default' : 'outline'}
                      className={cn('h-auto min-h-12 justify-start whitespace-normal rounded-xl px-4 py-3 text-left leading-6 transition-all', isSelected ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20' : 'border-border/80 bg-background text-foreground hover:border-primary/40 hover:bg-primary/[0.03]')}
                      onClick={() => handleOptionSelect(option)}
                    >
                      {option}
                    </Button>
                  );
                })}
              </div>
              {value.trim().length > 0 && !hasMatchedChoice ? <Textarea id={`${question.name}-loaded-answer`} value={value} onChange={(event: ChangeEvent<HTMLTextAreaElement>) => handleFieldChange(question.name, event.target.value)} placeholder="Edit loaded answer..." className="min-h-[100px] rounded-xl bg-background focus-visible:ring-primary/20" /> : null}
            </div>
          ) : null}
          {question.type === 'number' ? <Input id={question.name} type="number" value={value} onChange={(event: ChangeEvent<HTMLInputElement>) => handleFieldChange(question.name, event.target.value)} placeholder="Enter number..." className="h-11 rounded-xl border-input/80 bg-background focus-visible:ring-primary/20" /> : null}
          {question.type === 'text' ? <Input id={question.name} value={value} onChange={(event: ChangeEvent<HTMLInputElement>) => handleFieldChange(question.name, event.target.value)} placeholder="Enter answer..." className="h-11 rounded-xl border-input/80 bg-background focus-visible:ring-primary/20" /> : null}
          {question.type === 'multiline' ? <Textarea id={question.name} value={value} onChange={(event: ChangeEvent<HTMLTextAreaElement>) => handleFieldChange(question.name, event.target.value)} placeholder="Enter answer..." className="min-h-[140px] rounded-xl border-input/80 bg-background focus-visible:ring-primary/20" /> : null}

        </div>
      </div>
    );
  };

  return (
    <div className="min-h-full overflow-y-auto bg-[radial-gradient(ellipse_at_top_right,rgba(0,159,148,0.07),transparent_28rem),linear-gradient(180deg,#f8fbfd_0%,#f3f7fa_100%)] text-foreground">
      <div className="mx-auto flex min-h-full max-w-6xl flex-col px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: 'easeOut' as const }} className="flex min-h-full flex-1 flex-col space-y-5 sm:space-y-6">
          <div className="flex flex-col gap-3 border-b border-border/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <Badge variant="secondary" className="mb-3 rounded-full border border-primary/10 bg-primary/[0.06] px-3 py-1 text-xs font-semibold tracking-wide text-primary">IDEA INTAKE</Badge>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Submit a new idea</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">Share the transportation challenge and the solution you have in mind. Your progress is saved as you move through the request.</p>
            </div>
            <div className="hidden items-center gap-2 rounded-xl border border-border/70 bg-white/80 px-3.5 py-2.5 text-xs font-medium text-muted-foreground shadow-sm sm:flex">
              <FileText className="size-4 text-primary" aria-hidden="true" />
              Guided request
            </div>
          </div>

          <Card className="overflow-hidden rounded-2xl border border-primary/10 bg-card p-0 shadow-[0_20px_50px_-34px_rgba(4,85,148,0.42)]">
            <CardHeader className="space-y-5 bg-gradient-to-br from-primary via-primary to-[#034574] px-5 py-6 text-primary-foreground sm:px-8 sm:py-7">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-white/15 text-accent shadow-inner ring-1 ring-white/15 sm:size-14"><FileText className="size-6 sm:size-7" /></div>
                  <div>
                    <CardTitle className="text-2xl leading-tight text-primary-foreground sm:text-3xl">{isReview ? 'Review & Submit' : currentSection.title}</CardTitle>
                    <CardDescription className="mt-1 max-w-3xl text-sm leading-6 text-white/80">{isReview ? 'Review all answers grouped by section before final submission.' : latestRecord ? 'Latest record from DecisionFrameworkQuestions is loaded into this form.' : `Section ${activeSectionIndex + 1} of ${sections.length}. Complete this section, then continue.`}</CardDescription>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary" className="rounded-full bg-white text-primary shadow-sm">{answeredCount} of {questions.length} answered</Badge>
                  <Badge variant="outline" className="rounded-full border-white/30 bg-white/10 text-white">
                    {isQuestionBankLoading ? 'Checking question bank…' : 'Questions 1.1–1.10'}
                  </Badge>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                <div className="h-2.5 overflow-hidden rounded-full bg-white/20 shadow-inner" role="progressbar" aria-valuenow={progressValue} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${progressValue}%` }} />
                </div>
                <span className="text-sm font-semibold text-white/90">{progressValue}% complete</span>
              </div>
            </CardHeader>
          </Card>

          <Card className="overflow-hidden rounded-2xl border border-border/70 bg-white/90 shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-secondary/10 text-secondary ring-1 ring-secondary/10">
                  <Upload className="size-5" aria-hidden="true" />
                </div>
                <div>
                  <CardTitle className="text-lg">Supporting documents</CardTitle>
                  <CardDescription className="mt-1 leading-5">
                    Add relevant files to give reviewers more context.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              <Label htmlFor="supporting-documents" className="text-sm font-semibold">Choose documents</Label>
              <Input
                id="supporting-documents"
                type="file"
                multiple
                disabled={isUploadingDocuments}
                onChange={(event: ChangeEvent<HTMLInputElement>) => { void handleSupportingDocumentsChange(event); }}
                aria-describedby="supporting-documents-help"
                className="h-auto cursor-pointer rounded-xl border-dashed border-border bg-primary/[0.025] p-3 transition-colors file:mr-4 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-semibold file:text-primary-foreground hover:bg-primary/[0.045]"
              />
              <p id="supporting-documents-help" className="text-xs leading-5 text-muted-foreground sm:text-sm">
                Files upload as soon as selected. Maximum file size is 250 MB; existing files with the same name are renamed to avoid overwriting.
              </p>
              {isUploadingDocuments ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  Uploading files to SharePoint...
                </p>
              ) : null}
              {uploadedDocuments.length > 0 ? (
                <ul className="space-y-2" aria-label="Uploaded supporting documents">
                  {uploadedDocuments.map((document, index) => (
                    <li key={`${document.id}-${index}`} className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background p-3 text-sm">
                      <span className="min-w-0 truncate">{document.name}</span>
                      {document.webUrl ? (
                        <a href={document.webUrl} target="_blank" rel="noreferrer" className="shrink-0 font-medium text-primary underline-offset-4 hover:underline">
                          Open in SharePoint
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </CardContent>
          </Card>

          <div className="space-y-6">

            {isReview ? (
              <div className="space-y-4">
                {sections.map((section: Section, index: number) => {
                  const sectionQuestions = questions.filter((question: Question) => question.number >= section.start && question.number <= section.end);
                  const sectionAnswered = sectionQuestions.filter((question: Question) => formData[question.name].trim().length > 0).length;
                  return (
                    <Card key={section.title} className="rounded-2xl border-border/70 shadow-sm">
                      <CardHeader className="flex flex-row items-center justify-between gap-4"><div><CardTitle>{section.title}</CardTitle><CardDescription>{sectionAnswered} of {sectionQuestions.length} answered</CardDescription></div><Button variant="outline" className="rounded-xl" onClick={() => setActiveSectionIndex(index)}>Edit</Button></CardHeader>
                      <CardContent className="space-y-3">
                        {sectionQuestions.map((question: Question) => renderQuestion(question))}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card id="submission-form-card" className="flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-0 shadow-sm">
                <CardHeader className="border-b border-white/10 bg-gradient-to-r from-primary to-[#075f9d] px-5 py-6 text-primary-foreground sm:px-8 sm:py-7">
                  <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                    <div className="flex min-w-0 items-start gap-4">
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-accent shadow-inner ring-1 ring-white/15">
                        <span className="text-base font-bold leading-none">{currentSection.columnPrefix}</span>
                      </div>
                      <div className="min-w-0 space-y-2">
                        <CardTitle className="whitespace-normal break-words text-2xl leading-tight text-primary-foreground sm:text-3xl">{currentSection.title}</CardTitle>
                        <CardDescription className="max-w-3xl whitespace-normal break-words text-sm leading-6 text-white/80 sm:text-base">Answer only the questions in this section. Progress is saved as you move through the framework.</CardDescription>
                      </div>
                    </div>
                    <Badge variant="secondary" className="w-fit shrink-0 rounded-full bg-white/15 text-white ring-1 ring-white/20">Section {activeSectionIndex + 1} of {sections.length}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 space-y-5 bg-card p-5 text-card-foreground sm:p-6">
                  {currentSection.subsections ? (
                    <>

                      {currentSection.subsections.map((subsection: { title: string; start: number; end: number }) => {
                        const subsectionQuestions = currentQuestions.filter((question: Question) => question.number >= subsection.start && question.number <= subsection.end);
                        return (
                          <section id={`submission-subsection-${subsection.start}`} key={subsection.title} className="scroll-mt-6 space-y-4 rounded-2xl border border-border/70 bg-muted/15 p-4 text-card-foreground sm:p-5">
                            <div className="flex flex-col gap-1 border-b border-border pb-3 sm:flex-row sm:items-end sm:justify-between">
                              <div>
                                <h3 className="text-lg font-semibold text-card-foreground">{subsection.title}</h3>
                                <p className="text-sm text-muted-foreground">Questions {subsectionQuestions[0]?.columnLabel.split(' ')[0]} through {subsectionQuestions[subsectionQuestions.length - 1]?.columnLabel.split(' ')[0]}</p>
                              </div>
                              <Badge variant="secondary">{subsectionQuestions.filter((question: Question) => formData[question.name].trim().length > 0).length} / {subsectionQuestions.length}</Badge>
                            </div>
                            {subsectionQuestions.map((question: Question) => renderQuestion(question))}
                          </section>
                        );
                      })}
                      {currentQuestions.filter((question: Question) => !currentSection.subsections?.some((subsection: { title: string; start: number; end: number }) => question.number >= subsection.start && question.number <= subsection.end)).map((question: Question) => renderQuestion(question))}
                    </>
                  ) : (
                    currentQuestions.map((question: Question) => renderQuestion(question))
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="sticky bottom-0 z-20 flex items-center justify-between gap-3 rounded-2xl border border-primary/10 bg-white/95 p-3 text-card-foreground shadow-[0_-8px_30px_-20px_rgba(4,85,148,0.35)] backdrop-blur-md sm:px-5 sm:py-3.5">
            <span className="text-xs font-medium text-muted-foreground sm:text-sm">Request section <span className="mx-1 text-border">·</span> 14 questions</span>
            <Button className="h-11 rounded-xl px-5 shadow-sm shadow-primary/15 sm:px-7" onClick={handleFinalSubmit} disabled={isSubmitting || answeredCount === 0}>
              {isSubmitting ? 'Submitting...' : 'Submit Idea'}
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
