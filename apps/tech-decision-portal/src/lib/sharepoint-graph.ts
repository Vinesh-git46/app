import {
  getSharePointItems,
  getSharePointSourceMetadata,
  SHAREPOINT_LIST_ITEMS_QUERY_KEY,
  type SharePointApiItem,
  type SharePointSourceKey,
} from '@/api/sharepointApi';
import { SHAREPOINT_LISTS, type SharePointListKey } from './sharepoint-config';

export {
  getCurrentAccount,
  getGraphAccessToken,
  getSharePointErrorMessage,
  initializeSharePointAuth,
  msalInstance,
  signInToSharePoint,
  signOutFromSharePoint,
} from './auth-service';

export { SHAREPOINT_LIST_ITEMS_QUERY_KEY };

export interface SharePointDrive {
  id: string;
  name: string;
}

export interface SharePointDriveItem {
  id: string;
  name: string;
  webUrl?: string;
  folder?: Record<string, unknown>;
}

export interface SharePointListItem {
  id: string;
  fields?: Record<string, unknown>;
}

export interface SharePointColumn {
  id: string;
  name: string;
  displayName: string;
  hidden?: boolean;
  readOnly?: boolean;
  text?: Record<string, unknown>;
  number?: Record<string, unknown>;
  boolean?: Record<string, unknown>;
  dateTime?: Record<string, unknown>;
  choice?: Record<string, unknown>;
  lookup?: Record<string, unknown>;
  personOrGroup?: Record<string, unknown>;
}

const sourceForList: Record<SharePointListKey, SharePointSourceKey> = {
  DecisionFrameworkQuestions: 'decisionframeworkquestions',
  BlueprintQuestions: 'blueprintquestions',
  KnowledgeSources: 'knowledgesources',
  QuestionKnowledgeMapping: 'questionknowledgemapping',
  AssesmentSynopsis: 'assesmentsynopsis',
  PJSQuestions: 'pjsquestions',
};

const getListKey = (listKeyOrName: string): SharePointListKey => {
  const found = (Object.keys(SHAREPOINT_LISTS) as SharePointListKey[]).find((key) =>
    key.toLowerCase() === listKeyOrName.toLowerCase()
    || SHAREPOINT_LISTS[key].name.toLowerCase() === listKeyOrName.toLowerCase(),
  );
  if (!found) throw new Error(`SharePoint list '${listKeyOrName}' is not configured.`);
  return found;
};

export async function getSharePointListColumns(listKey = 'DecisionFrameworkQuestions'): Promise<SharePointColumn[]> {
  const metadata = await getSharePointSourceMetadata(sourceForList[getListKey(listKey)]);
  return metadata.columns.map((column) => ({
    id: column.name,
    name: column.name,
    displayName: column.displayName,
    hidden: column.hidden,
    readOnly: column.readOnly,
  }));
}

export async function getSharePointListItems(
  listKey = 'DecisionFrameworkQuestions',
  limit = Number.POSITIVE_INFINITY,
): Promise<SharePointListItem[]> {
  const items = await getSharePointItems(sourceForList[getListKey(listKey)]);
  return items.slice(0, limit).map((item: SharePointApiItem) => ({ id: item.id, fields: item.fields }));
}

export async function getSharePointDocumentLibraries(): Promise<SharePointDrive[]> {
  throw new Error('Document-library data is not connected to the configured SharePoint sources.');
}

export async function getSharePointDriveItems(
  _driveId: string,
  _folderId?: string,
): Promise<SharePointDriveItem[]> {
  throw new Error('Document-library data is not connected to the configured SharePoint sources.');
}