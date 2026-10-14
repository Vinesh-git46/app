import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { FileText, FolderOpen, Link2, MessageSquareText, Search, Share2, Sparkles, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { KnowledgeSources } from '@/generated/models/knowledge-sources-model';

type MicrosoftSource = 'SharePoint' | 'OneDrive' | 'Teams';

type Microsoft365KnowledgeWorkspaceProps = {
  sources: KnowledgeSources[];
  isLoading: boolean;
};

const sourceOptions: Array<{ name: MicrosoftSource; description: string; icon: typeof FolderOpen }> = [
  { name: 'SharePoint', description: 'Team libraries and governed reference documents', icon: FolderOpen },
  { name: 'OneDrive', description: 'Working files shared by blueprint contributors', icon: FileText },
  { name: 'Teams', description: 'Channel discussions, decisions, and shared files', icon: MessageSquareText },
];

const detectSource = (source: KnowledgeSources): MicrosoftSource => {
  const value = `${source.knowledgeSourceType ?? ''} ${source.urllink ?? ''}`.toLowerCase();
  if (value.includes('teams')) return 'Teams';
  if (value.includes('onedrive') || value.includes('1drv')) return 'OneDrive';
  return 'SharePoint';
};

export function Microsoft365KnowledgeWorkspace({ sources, isLoading }: Microsoft365KnowledgeWorkspaceProps) {
  const [query, setQuery] = useState('');
  const [answer, setAnswer] = useState('');
  const [selectedSource, setSelectedSource] = useState<MicrosoftSource | 'All'>('All');
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  const filteredSources = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return sources.filter((source: KnowledgeSources) => {
      const provider = detectSource(source);
      const matchesProvider = selectedSource === 'All' || provider === selectedSource;
      const searchable = [source.title, source.description, source.keyTopicsCovered, source.owner, provider].join(' ').toLowerCase();
      return matchesProvider && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [query, selectedSource, sources]);

  const searchKnowledge = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!query.trim()) {
      toast.info('Enter a question or topic to search Microsoft 365 knowledge.');
      return;
    }
    if (filteredSources.length === 0) {
      setAnswer('No connected knowledge sources match this search. Add or link a Microsoft 365 source, then try again.');
      return;
    }
    const titles = filteredSources.slice(0, 3).map((source: KnowledgeSources) => source.title).join(', ');
    setAnswer(`Found ${filteredSources.length} relevant source${filteredSources.length === 1 ? '' : 's'}: ${titles}. Open a source below to review the authoritative content.`);
  };

  const chooseFiles = (event: ChangeEvent<HTMLInputElement>): void => {
    const files = Array.from(event.target.files ?? []);
    setPendingFiles(files);
    if (files.length > 0) toast.success(`${files.length} file${files.length === 1 ? '' : 's'} ready to add to SharePoint.`);
    event.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-3">
        {sourceOptions.map(({ name, description, icon: Icon }) => {
          const count = sources.filter((source: KnowledgeSources) => detectSource(source) === name).length;
          return (
            <Card key={name} className="border-l-4 border-l-primary">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Icon className="size-5" /></div>
                  <Badge variant={count > 0 ? 'default' : 'secondary'}>{count > 0 ? `${count} connected` : 'Ready to connect'}</Badge>
                </div>
                <CardTitle className="pt-2">{name}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Sparkles className="size-5" />Search and answer</CardTitle>
            <CardDescription>Search linked Microsoft 365 knowledge while keeping the original files in Microsoft 365.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form className="flex flex-col gap-3 sm:flex-row" onSubmit={searchKnowledge}>
              <div className="relative flex-1"><Search className="absolute left-3 top-3 size-4" /><Input className="pl-9" value={query} onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)} placeholder="Ask about a policy, decision, or blueprint topic" /></div>
              <Button type="submit">Search knowledge</Button>
            </form>
            <div className="flex flex-wrap gap-2">
              {(['All', 'SharePoint', 'OneDrive', 'Teams'] as const).map((provider: MicrosoftSource | 'All') => <Button key={provider} type="button" size="sm" variant={selectedSource === provider ? 'default' : 'outline'} onClick={() => setSelectedSource(provider)}>{provider}</Button>)}
            </div>
            {answer ? <div className="rounded-lg bg-accent p-4 text-accent-foreground"><p className="font-semibold">Knowledge result</p><p className="mt-1 text-sm">{answer}</p></div> : null}
            <div className="space-y-2">
              {isLoading ? <p className="text-sm text-muted-foreground">Loading connected sources…</p> : filteredSources.map((source: KnowledgeSources) => (
                <div key={source.id} className="flex flex-col gap-3 rounded-lg border bg-card p-4 text-card-foreground sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{source.title}</p><Badge variant="secondary">{detectSource(source)}</Badge></div><p className="mt-1 text-sm text-muted-foreground">{source.description || source.keyTopicsCovered || 'Linked Microsoft 365 knowledge source'}</p></div>
                  {source.urllink ? <Button asChild variant="outline" size="sm"><a href={source.urllink} target="_blank" rel="noreferrer"><Link2 className="size-4" />Open</a></Button> : <Badge variant="outline">Link needed</Badge>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader><CardTitle>Manage files</CardTitle><CardDescription>Add governed files to SharePoint or link content that remains in OneDrive and Teams.</CardDescription></CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2"><Label htmlFor="m365-upload">Upload to SharePoint</Label><Input id="m365-upload" type="file" multiple onChange={chooseFiles} /><p className="text-sm text-muted-foreground">Files are prepared here, then saved with a knowledge source record.</p></div>
            {pendingFiles.length > 0 ? <div className="space-y-2 rounded-lg bg-muted p-3 text-muted-foreground">{pendingFiles.map((file: File) => <p key={`${file.name}-${file.size}`} className="truncate text-sm"><UploadCloud className="mr-2 inline size-4" />{file.name}</p>)}</div> : null}
            <Button className="w-full" onClick={() => toast.info('Use Knowledge Sources to save metadata and the Microsoft 365 link for these files.')}><UploadCloud className="size-4" />Add source details</Button>
            <div className="border-t pt-5"><p className="font-semibold">Link existing content</p><p className="mt-1 text-sm text-muted-foreground">Copy a SharePoint, OneDrive, or Teams link into a knowledge source. Permissions continue to be managed by Microsoft 365.</p><Button className="mt-3 w-full" variant="outline" onClick={() => toast.info('Create a Knowledge Source and paste the Microsoft 365 sharing link in Storage Location.')}><Share2 className="size-4" />Link Microsoft 365 content</Button></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
