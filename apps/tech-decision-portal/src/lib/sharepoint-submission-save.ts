import type { DecisionFrameworkQuestions } from '../generated/models/decision-framework-questions-model';
import { DecisionFrameworkQuestionsService } from '../generated/services/decision-framework-questions-service';
import { SHAREPOINT_LISTS } from './sharepoint-config';
import { SHAREPOINT_SITE_URL } from './sharepoint-config';

export const SHAREPOINT_SUBMISSION_MODEL_NAME = 'DecisionFrameworkQuestions';
export const SHAREPOINT_SUBMISSION_DATASOURCE_NAME = 'DecisionFrameworkQuestions';
export const SHAREPOINT_SUBMISSION_CONNECTED_KEYS = ['DecisionFrameworkQuestions'] as const;
export const SHAREPOINT_SUBMISSION_LIST_NAME = SHAREPOINT_LISTS.DecisionFrameworkQuestions.name;
export const SHAREPOINT_SUBMISSION_SITE_URL = SHAREPOINT_SITE_URL;
export const SHAREPOINT_SUBMISSION_LIST_URL = `${SHAREPOINT_SUBMISSION_SITE_URL}/Lists/${SHAREPOINT_SUBMISSION_LIST_NAME}/AllItems.aspx`;

export type SharePointSubmissionAnswersInput = {
  submissionId: string;
  existingItemId?: string;
  submittedAt: string;
  submitterName: string;
  submitterEmail: string;
  title: string;
  status: string;
  formData: Record<string, unknown>;
  emailID: string;
  resolvedAnswers: Record<string, unknown>;
};

export type SharePointSaveResult = {
  skipped: boolean;
  listUrl: string;
  itemId?: string;
  operation: 'created' | 'updated';
  dataSourceName: string;
};

export type DecisionFrameworkRecord = {
  id: number;
  answers: Record<string, string>;
};

type SharePointApiRecord = Record<string, unknown>;

const joinValues = (value: unknown): string => {
  if (Array.isArray(value)) {
    return value.filter((item: unknown) => item !== undefined && item !== null && item !== '').join('; ');
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  if (typeof value === 'number') {
    return value.toString();
  }

  if (typeof value === 'string') {
    return value;
  }

  return '';
};

export const validateSharePointDatasource = (): void => {
  if (!SHAREPOINT_SUBMISSION_SITE_URL.startsWith('https://')) {
    throw new Error('SharePoint submission site is not configured.');
  }
};

export const mapSubmissionAnswersToSharePointApiRecord = (input: SharePointSubmissionAnswersInput): SharePointApiRecord => {
  const configuredFields = SHAREPOINT_LISTS.DecisionFrameworkQuestions.fields;
  return Object.entries(input.formData).reduce<SharePointApiRecord>((record, [property, value]) => {
    if (property !== 'title' && property in configuredFields) record[property] = joinValues(value);
    return record;
  }, { title: input.title });
};

const getErrorMessage = (operation: string, error: unknown): string => {
  const message = error instanceof Error ? error.message : 'Unknown SharePoint connector error';
  return `${operation} failed using backend datasource '${SHAREPOINT_SUBMISSION_DATASOURCE_NAME}' and SharePoint list '${SHAREPOINT_SUBMISSION_LIST_NAME}': ${message}`;
};

export const loadCurrentUserAssessmentFromSharePoint = async (): Promise<undefined> => {
  console.info('[SharePoint] Load draft is temporarily disabled for create-only submit testing.');
  return undefined;
};

export const createAssessmentInSharePoint = async (
  input: SharePointSubmissionAnswersInput,
 ): Promise<SharePointSaveResult> => {
  validateSharePointDatasource();
  const record = mapSubmissionAnswersToSharePointApiRecord(input);

  try {
    const createdRecord = await DecisionFrameworkQuestionsService.create(record as Omit<DecisionFrameworkQuestions, 'id'>);

    return {
      skipped: false,
      listUrl: SHAREPOINT_SUBMISSION_LIST_URL,
      itemId: String(createdRecord.id),
      operation: 'created',
      dataSourceName: SHAREPOINT_SUBMISSION_DATASOURCE_NAME,
    };
  } catch (error: unknown) {
    throw new Error(getErrorMessage(`Create ${SHAREPOINT_SUBMISSION_LIST_NAME} record operation`, error));
  }
};

export const updateAssessmentInSharePoint = async (
  itemId: string,
  input: SharePointSubmissionAnswersInput,
 ): Promise<SharePointSaveResult> => {
  validateSharePointDatasource();

  if (!itemId) {
    throw new Error(`Cannot update SharePoint because the ${SHAREPOINT_SUBMISSION_LIST_NAME} item ID is missing.`);
  }

  const record = mapSubmissionAnswersToSharePointApiRecord(input);

  try {
    await DecisionFrameworkQuestionsService.update(itemId, record as Partial<Omit<DecisionFrameworkQuestions, 'id'>>);

    return {
      skipped: false,
      listUrl: SHAREPOINT_SUBMISSION_LIST_URL,
      itemId,
      operation: 'updated',
      dataSourceName: SHAREPOINT_SUBMISSION_DATASOURCE_NAME,
    };
  } catch (error: unknown) {
    throw new Error(getErrorMessage(`Update ${SHAREPOINT_SUBMISSION_LIST_NAME} item '${itemId}'`, error));
  }
};

export const saveSubmissionAnswersToSharePoint = async (
  input: SharePointSubmissionAnswersInput,
 ): Promise<SharePointSaveResult> => {
  return input.existingItemId
    ? updateAssessmentInSharePoint(input.existingItemId, input)
    : createAssessmentInSharePoint(input);
};

export const saveDraftToSharePoint = async (
  input: SharePointSubmissionAnswersInput,
 ): Promise<SharePointSaveResult> => {
  return saveSubmissionAnswersToSharePoint({ ...input, status: 'Draft' });
};
