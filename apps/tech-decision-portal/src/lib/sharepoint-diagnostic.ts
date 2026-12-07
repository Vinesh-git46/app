import { getCurrentAccount } from './auth-service';
import { getSharePointItems, getSharePointSourceMetadata } from '@/api/sharepointApi';

export async function runSharePointConnectionDiagnostic() {
  if (!getCurrentAccount()) throw new Error('Sign in to SharePoint before running the connection diagnostic.');

  const [metadata, allItems] = await Promise.all([
    getSharePointSourceMetadata('blueprintquestions'),
    getSharePointItems('blueprintquestions'),
  ]);
  const items = allItems.slice(0, 5);
  const result = {
    signedIn: true,
    source: metadata.source,
    listName: metadata.displayName,
    itemCount: items.length,
    itemIds: items.map((item) => item.id),
  };

  console.info('[SharePoint diagnostic] Connection succeeded.', result);
  return result;
}