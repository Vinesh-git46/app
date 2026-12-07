import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getSharePointErrorMessage, SHAREPOINT_LIST_ITEMS_QUERY_KEY } from '@/lib/sharepoint-graph';
import { getSharePointItems } from '@/api/sharepointApi';
import { SHAREPOINT_LISTS, type SharePointListKey } from '@/lib/sharepoint-config';
import { SOURCE_BY_LIST_KEY } from '@/services/sharepointDataService';

const listLabels: Record<SharePointListKey, string> = {
  AssesmentSynopsis: 'Assessment Synopsis',
  PJSQuestions: 'PJS Questions',
  QuestionKnowledgeMapping: 'Question Knowledge Mapping',
  KnowledgeSources: 'Knowledge Sources',
  BlueprintQuestions: 'Blueprint Questions',
  DecisionFrameworkQuestions: 'Decision Framework Questions',
};

const systemColumns = new Set([
  '@odata.etag', 'id', 'contenttype', 'modified', 'created', 'author', 'authorlookupid', 'editor', 'editorlookupid',
  'appauthor', 'appauthorlookupid', 'appeditor', 'appeditorlookupid',
  'attachments', 'edit', 'linktitlenomenu', 'linktitle', 'docicon', 'itemchildcount', 'folderchildcount',
  '_uiversionstring', 'complianceassetid',
]);

interface SharePointListDataProps {
  initialListKey?: SharePointListKey;
  availableLists?: SharePointListKey[];
  title?: string;
  description?: string;
}

const formatFieldValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) return value.map(formatFieldValue).join(', ');
  return JSON.stringify(value);
};

export function SharePointListData({
  initialListKey = 'DecisionFrameworkQuestions',
  availableLists = Object.keys(SHAREPOINT_LISTS) as SharePointListKey[],
  title = 'SharePoint list data',
  description = 'Read-only records from the configured SharePoint site.',
}: SharePointListDataProps) {
  const [selectedListKey, setSelectedListKey] = useState<SharePointListKey>(initialListKey);
  const { data: items = [], isPending, isFetching, isError, error, refetch } = useQuery({
    queryKey: [...SHAREPOINT_LIST_ITEMS_QUERY_KEY, selectedListKey],
    queryFn: () => getSharePointItems(SOURCE_BY_LIST_KEY[selectedListKey]),
    retry: false,
  });

  const columns = [...new Set(items.flatMap((item) => Object.keys(item.fields ?? {})))]
    .filter((name) => !name.startsWith('_') && !name.startsWith('@odata.') && !systemColumns.has(name.toLowerCase()));

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            {availableLists.length > 1 ? (
              <Select value={selectedListKey} onValueChange={(value) => setSelectedListKey(value as SharePointListKey)}>
                <SelectTrigger className="min-w-56 flex-1 sm:flex-none" aria-label="SharePoint list">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableLists.map((key) => (
                    <SelectItem key={key} value={key}>{listLabels[key]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={() => void refetch()}
              disabled={isFetching}
              aria-label="Refresh SharePoint list data"
            >
              <RefreshCw className={`mr-2 size-4${isFetching ? ' animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <p role="status" className="text-sm text-muted-foreground">Loading SharePoint data</p>
        ) : null}

        {isError ? (
          <Alert variant="destructive">
            <AlertTitle>Unable to load SharePoint data</AlertTitle>
            <AlertDescription>{getSharePointErrorMessage(error)}</AlertDescription>
          </Alert>
        ) : null}

        {!isPending && !isError && items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No SharePoint records found</p>
        ) : null}

        {!isPending && !isError && items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column} scope="col" className="border bg-muted px-3 py-2 font-medium">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    {columns.map((column) => (
                      <td key={column} className="border px-3 py-2 align-top">
                        {formatFieldValue(item.fields?.[column])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}