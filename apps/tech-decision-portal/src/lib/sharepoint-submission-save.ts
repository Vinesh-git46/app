import { initialize } from '@microsoft/power-apps/app';
import { getClient } from '@microsoft/power-apps/data';
import type { IOperationResult } from '@microsoft/power-apps/data';

export const SHAREPOINT_SUBMISSION_MODEL_NAME = 'DecisionFrameworkQuestionaire';
export const SHAREPOINT_SUBMISSION_DATASOURCE_NAME = 'DecisionFrameworkQuestionaire';
export const SHAREPOINT_SUBMISSION_CONNECTED_KEYS = ['DecisionFrameworkQuestionaire'] as const;
export const SHAREPOINT_SUBMISSION_TABLE_ID = '870949fc-a624-4ba3-8291-602bde4fce14';
export const SHAREPOINT_SUBMISSION_LIST_NAME = 'DecisionFrameworkQuestionaire';
export const SHAREPOINT_SUBMISSION_SITE_URL = 'https://arcadiso365.sharepoint.com/teams/BusinessIntelligenceData';
export const SHAREPOINT_SUBMISSION_LIST_URL = `${SHAREPOINT_SUBMISSION_SITE_URL}/Lists/DecisionFrameworkQuestionaire/AllItems.aspx`;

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

const decisionFrameworkClient = getClient({
  [SHAREPOINT_SUBMISSION_DATASOURCE_NAME]: {
    tableId: SHAREPOINT_SUBMISSION_TABLE_ID,
    version: '',
    primaryKey: 'ID',
    dataSourceType: 'Connector',
    apis: {},
  },
});

const assertOperationSuccess = <TData>(operation: string, result: IOperationResult<TData>): TData => {
  if (!result.success) {
    throw new Error(getErrorMessage(operation, result.error));
  }

  return result.data;
};

const metadataColumnKeys = [
  'Title',
  ...Array.from({ length: 79 }, (_value: unknown, index: number) => `field_${index + 1}`),
];

const writableColumnKeys = ['Title', ...Array.from({ length: 79 }, (_value: unknown, index: number) => `field_${index + 1}`)];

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

const getRecordValue = (row: SharePointApiRecord, key: string): unknown => {
  if (key === 'Title') {
    return row.Title ?? row.title;
  }

  return row[key];
};

const getRecordId = (row: SharePointApiRecord): number => {
  const rawId = row.ID ?? row.Id ?? row.id;

  if (typeof rawId === 'number') {
    return rawId;
  }

  if (typeof rawId === 'string' && /^\d+$/.test(rawId)) {
    return Number(rawId);
  }

  return 0;
};

const mapDecisionFrameworkRecord = (row: SharePointApiRecord): DecisionFrameworkRecord => ({
  id: getRecordId(row),
  answers: metadataColumnKeys.reduce((answers: Record<string, string>, key: string) => {
    answers[key] = joinValues(getRecordValue(row, key));
    return answers;
  }, {}),
});

const getSharePointItemId = (record: DecisionFrameworkRecord): string | undefined => {
  if (record.id > 0) {
    return record.id.toString();
  }

  return undefined;
};

export const validateSharePointDatasource = (): void => {
  console.info('[SharePoint] Using connected DecisionFrameworkQuestionaire datasource', {
    modelName: SHAREPOINT_SUBMISSION_MODEL_NAME,
    connectedDataSourceKey: SHAREPOINT_SUBMISSION_CONNECTED_KEYS[0],
    listName: SHAREPOINT_SUBMISSION_LIST_NAME,
    tableId: SHAREPOINT_SUBMISSION_TABLE_ID,
    siteUrl: SHAREPOINT_SUBMISSION_SITE_URL,
  });
};

export const mapSubmissionAnswersToSharePointApiRecord = (input: SharePointSubmissionAnswersInput): SharePointApiRecord => {
  const answers = writableColumnKeys.reduce((record: SharePointApiRecord, key: string) => {
    if (key === 'Title') {
      record.Title = input.title;
      return record;
    }

    record[key] = joinValues(input.formData[key]);
    return record;
  }, {});

  answers.field_1 = input.emailID;
  answers.LastModified = input.submittedAt;
  answers.Status = input.status;

  return answers;
};

const getErrorMessage = (operation: string, error: unknown): string => {
  const message = error instanceof Error ? error.message : 'Unknown SharePoint connector error';
  return `${operation} failed using direct datasource '${SHAREPOINT_SUBMISSION_DATASOURCE_NAME}' and SharePoint list '${SHAREPOINT_SUBMISSION_LIST_NAME}' (${SHAREPOINT_SUBMISSION_TABLE_ID}): ${message}`;
};

export const loadCurrentUserAssessmentFromSharePoint = async (): Promise<undefined> => {
  console.info('[SharePoint] Load draft is temporarily disabled for create-only submit testing.');
  return undefined;
};

export const createAssessmentInSharePoint = async (
  input: SharePointSubmissionAnswersInput,
 ): Promise<SharePointSaveResult> => {
  await initialize();
  validateSharePointDatasource();

  const record = mapSubmissionAnswersToSharePointApiRecord(input);

  try {
    const createdResult = await decisionFrameworkClient.createRecordAsync<SharePointApiRecord, SharePointApiRecord>(
      SHAREPOINT_SUBMISSION_DATASOURCE_NAME,
      record,
    );
    const createdDecisionRecord = mapDecisionFrameworkRecord(assertOperationSuccess(`Create ${SHAREPOINT_SUBMISSION_LIST_NAME} record operation`, createdResult));

    return {
      skipped: false,
      listUrl: SHAREPOINT_SUBMISSION_LIST_URL,
      itemId: getSharePointItemId(createdDecisionRecord),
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
  await initialize();
  validateSharePointDatasource();

  if (!itemId) {
    throw new Error(`Cannot update SharePoint because the ${SHAREPOINT_SUBMISSION_LIST_NAME} item ID is missing.`);
  }

  const record = mapSubmissionAnswersToSharePointApiRecord(input);

  try {
    const updateResult = await decisionFrameworkClient.updateRecordAsync<SharePointApiRecord, SharePointApiRecord>(
      SHAREPOINT_SUBMISSION_DATASOURCE_NAME,
      itemId,
      record,
    );
    assertOperationSuccess(`Update ${SHAREPOINT_SUBMISSION_LIST_NAME} item '${itemId}'`, updateResult);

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
  return createAssessmentInSharePoint(input);
};

export const saveDraftToSharePoint = async (
  input: SharePointSubmissionAnswersInput,
 ): Promise<SharePointSaveResult> => {
  return createAssessmentInSharePoint({ ...input, status: 'Draft' });
};
