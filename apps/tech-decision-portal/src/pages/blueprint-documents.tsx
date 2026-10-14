import { useMemo, useState, type ChangeEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { initialize } from '@microsoft/power-apps/app';
import { ExternalLink, FileText, FolderOpen, RefreshCw, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { AssesmentSynopsisService } from '@/generated/services/assesment-synopsis-service';

const sharePointFolderUrl = 'https://arcadiso365.sharepoint.com/teams/BusinessIntelligenceData/Shared%20Documents/Forms/AllItems.aspx?id=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents%2FBlueprint%20Assessment%20Outputs&viewid=74b682eb%2Ddd31%2D49e4%2D8d45%2Db2161c1fe5eb';
const folderBrowserBaseUrl = 'https://arcadiso365.sharepoint.com/teams/BusinessIntelligenceData/Shared%20Documents/Blueprint%20Assessment%20Outputs';



type SharePointDocument = {
  id: string;
  name: string;
  extension: string;
  openUrl: string;
};

type RawSharePointRow = {
  id?: string | number;
  ID?: string | number;
  title?: string;
  Title?: string;
  '{FilenameWithExtension}'?: string;
  '{Name}'?: string;
  '{Link}'?: string;
  '{Path}'?: string;
  '{FullPath}'?: string;
  '{IsFolder}'?: boolean;
  [key: string]: unknown;
};

const getTextValue = (value: unknown): string | undefined => {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
};

const getDocumentName = (row: RawSharePointRow): string | undefined => {
  return getTextValue(row['{FilenameWithExtension}']) ?? getTextValue(row['{Name}']) ?? getTextValue(row.title) ?? getTextValue(row.Title);
};

const getExtension = (name: string): string => {
  const parts = name.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : 'FILE';
};

const buildOpenUrl = (name: string): string => `${folderBrowserBaseUrl}/${encodeURIComponent(name)}`;

const isFileRow = (row: RawSharePointRow): boolean => row['{IsFolder}'] !== true;

const loadDocuments = async (): Promise<SharePointDocument[]> => {
  await initialize();
  const rows = (await AssesmentSynopsisService.getAll()) as RawSharePointRow[];

  return rows
    .filter((row: RawSharePointRow) => isFileRow(row))
    .map((row: RawSharePointRow, index: number): SharePointDocument | undefined => {
      const name = getDocumentName(row);

      if (!name) {
        return undefined;
      }

      const link = getTextValue(row['{Link}']);
      const id = String(row.id ?? row.ID ?? `${name}-${index}`);

      return {
        id,
        name,
        extension: getExtension(name),
        openUrl: link ?? buildOpenUrl(name),
      };
    })
    .filter((document: SharePointDocument | undefined): document is SharePointDocument => Boolean(document));
};

export default function BlueprintDocumentsPage() {
  const [query, setQuery] = useState('');

  const { data: documents = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['blueprint-documents'],
    queryFn: loadDocuments,
  });

  const visibleDocuments = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return documents;
    }

    return documents.filter((document: SharePointDocument) =>
      `${document.name} ${document.extension}`.toLowerCase().includes(normalizedQuery),
    );
  }, [documents, query]);

  const handleOpenFolder = () => {
    toast.info('Opening the SharePoint folder');
    window.open(sharePointFolderUrl, '_blank', 'noopener,noreferrer');
  };

  const handleRefresh = async () => {
    await refetch();
    toast.success('Document list refreshed');
  };

  const handleOpenDocument = (document: SharePointDocument) => {
    toast.info(`Opening ${document.name}`);
    window.open(document.openUrl, '_blank', 'noopener,noreferrer');
  };



  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' as const }}
        className="rounded-2xl border bg-card p-6 text-card-foreground shadow-sm"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5" />
              <h1 className="text-2xl font-semibold tracking-tight">Blueprint folder files</h1>
            </div>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Files returned by the authenticated SharePoint connection are shown directly on this screen. Use Open to launch any file in the browser.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={handleRefresh} disabled={isLoading}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            <Button onClick={handleOpenFolder}>
              <ExternalLink className="mr-2 h-4 w-4" />
              Open folder
            </Button>
          </div>
        </div>
      </motion.div>



      <Card>
        <CardHeader className="gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle>All documents</CardTitle>
            <CardDescription>{visibleDocuments.length} of {documents.length} files shown.</CardDescription>
          </div>
          <div className="relative w-full lg:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
              placeholder="Search files"
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="grid gap-3" aria-hidden="true">
              {[0, 1, 2].map((item: number) => (
                <div key={item} className="h-20 animate-pulse rounded-xl bg-skeleton" />
              ))}
            </div>
          ) : null}

          {!isLoading && visibleDocuments.length === 0 ? (
            <div className="grid gap-3 rounded-xl border bg-card p-4 text-card-foreground">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-primary p-2 text-primary-foreground">
                  <FolderOpen className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="font-medium">Blueprint Assessment Outputs</h2>
                  <p className="text-sm text-muted-foreground">Open the connected SharePoint document library to view available files.</p>
                </div>
                <Button onClick={handleOpenFolder}>
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Open
                </Button>
              </div>
            </div>
          ) : null}

          {!isLoading && visibleDocuments.length > 0 ? (
            <div className="grid gap-3">
              {visibleDocuments.map((document: SharePointDocument) => (
                <div key={document.id} className="grid gap-3 rounded-xl border bg-card p-4 text-card-foreground sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-primary p-2 text-primary-foreground">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-medium">{document.name}</h2>
                        <Badge variant="secondary">{document.extension}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">Document library file</p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button onClick={() => handleOpenDocument(document)}>
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Open
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
