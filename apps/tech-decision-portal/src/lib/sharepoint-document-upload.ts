import { getGraphAccessToken } from '@/lib/auth-service';

const GRAPH_API = 'https://graph.microsoft.com/v1.0';
const SHAREPOINT_HOST = 'arcadiso365.sharepoint.com';
const SHAREPOINT_SITE_PATH = '/teams/BusinessIntelligenceData';
const DOCUMENT_LIBRARY_NAMES = new Set(['documents', 'shared documents']);
const TARGET_FOLDER = 'Local Knowledge Files';
const MAX_FILE_SIZE = 250 * 1024 * 1024;
const UPLOAD_CHUNK_SIZE = 10 * 1024 * 1024;

interface GraphSite {
  id: string;
}

interface GraphDrive {
  id: string;
  name: string;
  webUrl?: string;
}

interface GraphCollection<T> {
  value: T[];
}

interface UploadSession {
  uploadUrl: string;
}

export interface UploadedSharePointDocument {
  id: string;
  name: string;
  webUrl?: string;
}

const getGraphError = async (response: Response): Promise<string> => {
  const body = await response.json().catch(() => undefined) as {
    error?: { message?: string };
  } | undefined;
  if (response.status === 403) {
    return `Access to the SharePoint document library was denied. Confirm this app has delegated Sites.Selected write access to the Business Intelligence Data site. ${body?.error?.message ?? ''}`.trim();
  }
  return body?.error?.message ?? `Microsoft Graph request failed with HTTP ${response.status}.`;
};

const graphRequest = async <T>(url: string, token: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      ...init?.headers,
    },
  });
  if (!response.ok) throw new Error(await getGraphError(response));
  return response.json() as Promise<T>;
};

const sanitizeFileName = (fileName: string): string => {
  const sanitized = fileName.replace(/["*:<>?/\\|]/g, '_').trim();
  if (!sanitized || sanitized === '.' || sanitized === '..') {
    throw new Error('The selected file has an invalid name.');
  }
  return sanitized;
};

export async function uploadDocumentToKnowledgeLibrary(file: File): Promise<UploadedSharePointDocument> {
  if (file.size === 0) throw new Error('The selected file is empty.');
  if (file.size > MAX_FILE_SIZE) throw new Error('Files must be 250 MB or smaller.');

  const token = await getGraphAccessToken();
  const siteUrl = `${GRAPH_API}/sites/${SHAREPOINT_HOST}:${SHAREPOINT_SITE_PATH}`;
  const site = await graphRequest<GraphSite>(siteUrl, token);
  const drives = await graphRequest<GraphCollection<GraphDrive>>(
    `${GRAPH_API}/sites/${encodeURIComponent(site.id)}/drives?$select=id,name,webUrl`,
    token,
  );
  const drive = drives.value.find((candidate) =>
    DOCUMENT_LIBRARY_NAMES.has(candidate.name.toLocaleLowerCase())
    || /\/Shared%20Documents(?:\/|$)/i.test(candidate.webUrl ?? ''),
  );
  if (!drive) {
    throw new Error('Could not find the Shared Documents library on the Business Intelligence Data SharePoint site.');
  }

  const fileName = sanitizeFileName(file.name);
  const uploadPath = [TARGET_FOLDER, fileName].map(encodeURIComponent).join('/');
  const sessionUrl = `${GRAPH_API}/drives/${encodeURIComponent(drive.id)}/root:/${uploadPath}:/createUploadSession`;
  const session = await graphRequest<UploadSession>(sessionUrl, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ item: { '@microsoft.graph.conflictBehavior': 'rename', name: fileName } }),
  });

  for (let start = 0; start < file.size; start += UPLOAD_CHUNK_SIZE) {
    const end = Math.min(start + UPLOAD_CHUNK_SIZE, file.size);
    const chunk = file.slice(start, end);
    const response = await fetch(session.uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Range': `bytes ${start}-${end - 1}/${file.size}`,
      },
      body: chunk,
    });
    if (!response.ok && response.status !== 202) {
      throw new Error(await getGraphError(response));
    }
    if (end === file.size) {
      const uploaded = await response.json() as UploadedSharePointDocument;
      return uploaded;
    }
  }

  throw new Error('The SharePoint upload did not return a completed file.');
}

export async function attachDocumentsToSubmissionList(itemId: string, files: File[]): Promise<void> {
  if (files.length === 0) return;

  const token = await getGraphAccessToken();
  const site = await graphRequest<GraphSite>(
    `${GRAPH_API}/sites/${SHAREPOINT_HOST}:${SHAREPOINT_SITE_PATH}`,
    token,
  );

  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = '';
    for (let index = 0; index < bytes.length; index += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
    }

    await graphRequest<unknown>(
      `${GRAPH_API}/sites/${encodeURIComponent(site.id)}/lists/DecisionFrameworkQuestions/items/${encodeURIComponent(itemId)}/attachments`,
      token,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: sanitizeFileName(file.name),
          contentBytes: btoa(binary),
        }),
      },
    );
  }
}

