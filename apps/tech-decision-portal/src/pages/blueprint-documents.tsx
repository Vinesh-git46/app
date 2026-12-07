import { useMemo, useState, type ChangeEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useMsal } from '@azure/msal-react';
import { ExternalLink, FileText, FolderOpen, RefreshCw, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getSharePointItems } from '@/api/sharepointApi';

const sharePointFolderUrl = 'https://arcadiso365.sharepoint.com/teams/BusinessIntelligenceData/Shared%20Documents/Forms/AllItems.aspx?id=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents%2FBlueprint%20Assessment%20Outputs&viewid=74b682eb%2Ddd31%2D49e4%2D8d45%2Db2161c1fe5eb';



type SharePointDocument = {
  id: string;
  name: string;
  source: string;
};

const loadDocuments = async (): Promise<SharePointDocument[]> => {
  const items = await getSharePointItems('assesmentsynopsis');
  return items.map((item) => ({
    id: item.id,
    name: String(item.fields.Title ?? item.fields.title ?? `Assessment synopsis #${item.id}`),
    source: 'Assessment Synopsis',
  }));
};

export default function BlueprintDocumentsPage() {
  const [query, setQuery] = useState('');
  const { accounts } = useMsal();

  const { data: documents = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['blueprint-documents'],
    queryFn: loadDocuments,
    enabled: accounts.length > 0,
    retry: false,
  });

  const visibleDocuments = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return documents;
    }

    return documents.filter((document: SharePointDocument) =>
      document.name.toLowerCase().includes(normalizedQuery),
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
              <h1 className="text-2xl font-semibold tracking-tight">Blueprint assessment synopsis</h1>
            </div>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Assessment synopsis records from the configured SharePoint list.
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
            <CardTitle>Synopsis records</CardTitle>
            <CardDescription>{visibleDocuments.length} of {documents.length} records shown.</CardDescription>
          </div>
          <div className="relative w-full lg:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
              placeholder="Search synopsis records"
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
                  <h2 className="font-medium">No assessment synopsis records</h2>
                  <p className="text-sm text-muted-foreground">A document link is not available in the configured synopsis list.</p>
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
                              <Badge variant="secondary">Record #{document.id}</Badge>
                      </div>
                            <p className="text-sm text-muted-foreground">{document.source}</p>
                    </div>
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
