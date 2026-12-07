export type SharePointSourceKey =
  | 'decisionframeworkquestions'
  | 'blueprintquestions'
  | 'knowledgesources'
  | 'questionknowledgemapping'
  | 'assesmentsynopsis'
  | 'pjsquestions';

export const SHAREPOINT_LIST_ITEMS_QUERY_KEY = ['sharepoint-list-items'] as const;

export interface SharePointApiItem {
  id: string;
  fields: Record<string, unknown>;
}

export interface SharePointColumnMetadata {
  name: string;
  displayName: string;
  hidden: boolean;
  readOnly: boolean;
  type: string | null;
}

export interface SharePointColumnName {
  name: string;
  displayName: string;
}

export interface SharePointItemsWithColumns {
  items: SharePointApiItem[];
  columns: SharePointColumnName[];
}

interface ApiResponse<T> {
  success: boolean;
  source: SharePointSourceKey;
  count?: number;
  items?: T[];
  item?: T;
  columns?: SharePointColumnName[];
  detail?: string;
}

const apiBaseUrl = (APP_ENV.API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });
  const data = await response.json().catch(() => undefined) as { detail?: string } | undefined;
  if (!response.ok) {
    throw new Error(data?.detail ?? `SharePoint API request failed with HTTP ${response.status}.`);
  }
  return data as T;
}

const sourcePath = (sourceKey: SharePointSourceKey): string =>
  `/api/sharepoint/${encodeURIComponent(sourceKey)}`;

export async function getSharePointItems(sourceKey: SharePointSourceKey): Promise<SharePointApiItem[]> {
  return (await getSharePointItemsWithColumns(sourceKey)).items;
}

export async function getSharePointItemsWithColumns(sourceKey: SharePointSourceKey): Promise<SharePointItemsWithColumns> {
  const data = await request<ApiResponse<SharePointApiItem>>(`${sourcePath(sourceKey)}/items`);
  if (!data.success || !Array.isArray(data.items)) throw new Error('SharePoint API returned an unexpected collection response.');
  if (!Array.isArray(data.columns)) throw new Error('SharePoint API did not return source column metadata.');
  return { items: data.items, columns: data.columns };
}

export async function getSharePointItem(sourceKey: SharePointSourceKey, itemId: string): Promise<SharePointApiItem> {
  return (await getSharePointItemWithColumns(sourceKey, itemId)).item;
}

export async function getSharePointItemWithColumns(
  sourceKey: SharePointSourceKey,
  itemId: string,
): Promise<{ item: SharePointApiItem; columns: SharePointColumnName[] }> {
  const data = await request<ApiResponse<SharePointApiItem>>(
    `${sourcePath(sourceKey)}/items/${encodeURIComponent(itemId)}`,
  );
  if (!data.success || !data.item) throw new Error('SharePoint API returned an unexpected item response.');
  if (!Array.isArray(data.columns)) throw new Error('SharePoint API did not return source column metadata.');
  return { item: data.item, columns: data.columns };
}

export async function createSharePointItem(
  sourceKey: SharePointSourceKey,
  fields: Record<string, unknown>,
): Promise<{ item: SharePointApiItem; columns: SharePointColumnName[] }> {
  const data = await request<ApiResponse<SharePointApiItem>>(sourcePath(sourceKey) + '/items', {
    method: 'POST',
    body: JSON.stringify({ fields }),
  });
  if (!data.success || !data.item || !Array.isArray(data.columns)) throw new Error('SharePoint API returned an unexpected create response.');
  return { item: data.item, columns: data.columns };
}

export async function updateSharePointItem(
  sourceKey: SharePointSourceKey,
  itemId: string,
  fields: Record<string, unknown>,
): Promise<{ item: SharePointApiItem; columns: SharePointColumnName[] }> {
  const data = await request<ApiResponse<SharePointApiItem>>(
    `${sourcePath(sourceKey)}/items/${encodeURIComponent(itemId)}`,
    { method: 'PATCH', body: JSON.stringify({ fields }) },
  );
  if (!data.success || !data.item || !Array.isArray(data.columns)) throw new Error('SharePoint API returned an unexpected update response.');
  return { item: data.item, columns: data.columns };
}

export async function getSharePointSourceMetadata(sourceKey: SharePointSourceKey): Promise<{
  source: SharePointSourceKey;
  displayName: string;
  type: string;
  webUrl?: string;
  columns: SharePointColumnMetadata[];
}> {
  return request(`${sourcePath(sourceKey)}/metadata`);
}