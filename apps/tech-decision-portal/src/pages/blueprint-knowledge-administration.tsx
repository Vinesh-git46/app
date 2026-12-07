import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, ChevronDown, FileText, LoaderCircle, Paperclip, Plus, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Microsoft365KnowledgeWorkspace } from '@/components/microsoft-365-knowledge-workspace';
import {
  useCreateKnowledgeSources,
  useKnowledgeSourcesList,
  useUpdateKnowledgeSources,
} from '@/generated/hooks/use-knowledge-sources';
import {
  useBlueprintQuestionsList,
} from '@/generated/hooks/use-blueprint-questions';
import {
  useCreateQuestionKnowledgeMapping,
  useQuestionKnowledgeMappingList,
  useUpdateQuestionKnowledgeMapping,
} from '@/generated/hooks/use-question-knowledge-mapping';
import type { KnowledgeSources } from '@/generated/models/knowledge-sources-model';
import type { BlueprintQuestions } from '@/generated/models/blueprint-questions-model';
import type { QuestionKnowledgeMapping } from '@/generated/models/question-knowledge-mapping-model';

const emptySource: Omit<KnowledgeSources, 'id'> = {
  title: '',
  knowledgeSourceName: '',
  description: '',
  purpose: '',
  knowledgeSourceType: '',
  businessArea: '',
  owner: '',
  keyTopicsCovered: '',
  intendedUse: '',
  limitations: '',
  urllink: '',
};

const textFields = [
  ['description', 'Description'],
  ['purpose', 'Purpose'],
  ['keyTopicsCovered', 'Key topics covered'],
  ['intendedUse', 'Intended use'],
  ['limitations', 'Limitations'],
] as const;

export default function BlueprintKnowledgeAdministrationPage() {
  const [sourceSearch, setSourceSearch] = useState('');
  const [selectedSource, setSelectedSource] = useState<KnowledgeSources | null>(null);
  const [sourceForm, setSourceForm] = useState<Omit<KnowledgeSources, 'id'>>(emptySource);
  const [selectedQuestionID, setSelectedQuestionID] = useState('');
  const [questionSearch, setQuestionSearch] = useState('');
  const [knowledgeSearch, setKnowledgeSearch] = useState('');
  const [selectedSourceIDs, setSelectedSourceIDs] = useState<string[]>([]);
  const [questionOpen, setQuestionOpen] = useState(false);
  const [sourcePickerOpen, setSourcePickerOpen] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);

  const sourcesQuery = useKnowledgeSourcesList({ orderBy: ['sourceID asc'] });
  const questionsQuery = useBlueprintQuestionsList({ orderBy: ['questionID asc'] });
  const mappingsQuery = useQuestionKnowledgeMappingList();
  const createSource = useCreateKnowledgeSources();
  const updateSource = useUpdateKnowledgeSources();
  const createMapping = useCreateQuestionKnowledgeMapping();
  const updateMapping = useUpdateQuestionKnowledgeMapping();

  const sources = sourcesQuery.data ?? [];
  const questions = questionsQuery.data ?? [];
  const mappings = mappingsQuery.data ?? [];
  const selectedQuestion = questions.find((question: BlueprintQuestions) => question.questionID === selectedQuestionID);

  const filteredSources = useMemo(() => {
    const query = sourceSearch.trim().toLowerCase();
    return sources.filter((source: KnowledgeSources) =>
      !query || source.sourceID?.toLowerCase().includes(query) || source.title.toLowerCase().includes(query),
    );
  }, [sourceSearch, sources]);

  const filteredQuestions = questions.filter((question: BlueprintQuestions) =>
    !questionSearch || question.questionID?.toLowerCase().includes(questionSearch.toLowerCase()),
  );
  const pickerSources = sources.filter((source: KnowledgeSources) => {
    const query = knowledgeSearch.toLowerCase();
    return !query || source.sourceID?.toLowerCase().includes(query) || source.title.toLowerCase().includes(query);
  });
  const mappedSources = sources.filter((source: KnowledgeSources) => selectedSourceIDs.includes(source.sourceID ?? ''));
  const isSavingSource = createSource.isPending || updateSource.isPending;
  const isSavingMapping = createMapping.isPending || updateMapping.isPending;

  useEffect(() => {
    const mapping = mappings.find((item: QuestionKnowledgeMapping) => item.questionID === selectedQuestionID);
    const ids = mapping?.knowledgeMapping?.split(';').map((id: string) => id.trim()).filter(Boolean) ?? [];
    setSelectedSourceIDs((current) =>
      current.length === ids.length && current.every((id, index) => id === ids[index]) ? current : ids,
    );
  }, [mappings, selectedQuestionID]);

  const selectSource = (source: KnowledgeSources) => {
    setSelectedSource(source);
    setAttachments([]);
    const { id: _id, ...editable } = source;
    setSourceForm(editable);
  };

  const updateField = (field: keyof Omit<KnowledgeSources, 'id'>, value: string) => {
    setSourceForm((current: Omit<KnowledgeSources, 'id'>) => ({ ...current, [field]: value }));
  };
  const addAttachments = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    setAttachments((current: File[]) => {
      const existingKeys = new Set(current.map((file: File) => `${file.name}-${file.size}-${file.lastModified}`));
      const newFiles = selectedFiles.filter((file: File) => !existingKeys.has(`${file.name}-${file.size}-${file.lastModified}`));
      return [...current, ...newFiles];
    });
    event.target.value = '';
  };

  const removeAttachment = (fileToRemove: File) => {
    setAttachments((current: File[]) => current.filter((file: File) => file !== fileToRemove));
  };


  const saveSource = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sourceForm.title.trim() && !sourceForm.knowledgeSourceName?.trim()) {
      toast.error('Knowledge Source Name is required.');
      return;
    }
    try {
      const basePayload = { ...sourceForm, title: sourceForm.title || sourceForm.knowledgeSourceName || '' };
      if (selectedSource) {
        await updateSource.mutateAsync({ id: String(selectedSource.id), changedFields: basePayload });
      } else {
        const sourceID = `KS-${String(sources.length + 1).padStart(2, '0')}`;
        await createSource.mutateAsync({ ...basePayload, sourceID });
      }
      await sourcesQuery.refetch();
      setSelectedSource(null);
      setSourceForm(emptySource);
      setAttachments([]);
      toast.success('Knowledge source saved successfully.');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Unable to save the knowledge source.');
    }
  };

  const saveMapping = async () => {
    if (!selectedQuestion || selectedSourceIDs.length === 0) return;
    const existing = mappings.find((item: QuestionKnowledgeMapping) => item.questionID === selectedQuestionID);
    const attachmentLinks = mappedSources
      .filter((source: KnowledgeSources) => Boolean(source.urllink))
      .map((source: KnowledgeSources) => `${source.sourceID ?? ''} | Supporting document | ${source.urllink ?? ''}`)
      .join('\n');
    const payload = {
      title: selectedQuestionID,
      questionID: selectedQuestionID,
      questionText: selectedQuestion.questionDescription || selectedQuestion.title,
      knowledgeMapping: selectedSourceIDs.join('; '),
      ...(attachmentLinks ? { knowledgeAttachmentLinks: attachmentLinks } : {}),
    };
    try {
      if (existing) {
        await updateMapping.mutateAsync({ id: String(existing.id), changedFields: payload });
      } else {
        await createMapping.mutateAsync(payload);
      }
      await mappingsQuery.refetch();
      toast.success('Knowledge source mapping saved successfully.');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Unable to save the knowledge source mapping.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="rounded-2xl bg-primary p-6 text-primary-foreground shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary-foreground p-2 text-foreground"><FileText className="size-6" /></div>
          <div><h1 className="text-2xl font-semibold">Blueprint Knowledge Administration</h1><p className="text-sm">Manage knowledge sources and connect them to blueprint questions.</p></div>
        </div>
      </header>

      <Tabs defaultValue="sources" className="space-y-5">
        <TabsList className="grid h-auto w-full grid-cols-3 sm:w-[660px]">
          <TabsTrigger value="sources">Knowledge Sources</TabsTrigger>
          <TabsTrigger value="microsoft-365">Microsoft 365</TabsTrigger>
          <TabsTrigger value="mapping">Map Knowledge Sources</TabsTrigger>
        </TabsList>

        <TabsContent value="sources">
          <div className="grid gap-6 xl:grid-cols-[390px_1fr]">
            <Card className="h-fit">
              <CardHeader><CardTitle>Knowledge Sources</CardTitle><CardDescription>Search by Source ID or title.</CardDescription></CardHeader>
              <CardContent className="space-y-4">
                <div className="relative"><Search className="absolute left-3 top-3 size-4" /><Input className="pl-9" value={sourceSearch} onChange={(event: ChangeEvent<HTMLInputElement>) => setSourceSearch(event.target.value)} placeholder="Search sources" /></div>
                <Button className="w-full" onClick={() => { setSelectedSource(null); setSourceForm(emptySource); setAttachments([]); }}><Plus className="size-4" />New Knowledge Source</Button>
                {sourcesQuery.isLoading ? <LoadingCards /> : (
                  <div className="max-h-[620px] space-y-2 overflow-y-auto pr-1">
                    {filteredSources.map((source: KnowledgeSources) => (
                      <button key={source.id} type="button" onClick={() => selectSource(source)} className="w-full rounded-xl border bg-card p-4 text-left text-card-foreground transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{source.sourceID || 'Pending ID'} · {source.title || source.knowledgeSourceName}</p><p className="mt-1 text-sm text-muted-foreground">{source.knowledgeSourceType || 'Type not set'} · {source.businessArea || 'Area not set'}</p><p className="text-sm text-muted-foreground">{source.owner || 'Owner not set'}</p></div>{source.urllink ? <Paperclip className="size-4 shrink-0" aria-label="Has attachment" /> : null}</div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>{selectedSource ? 'Edit Knowledge Source' : 'New Knowledge Source'}</CardTitle><CardDescription>Source ID is assigned automatically and cannot be edited.</CardDescription></CardHeader>
              <CardContent>
                <form className="grid gap-5 md:grid-cols-2" onSubmit={saveSource}>

                  <Field label="Knowledge Source Name" required><Input value={sourceForm.knowledgeSourceName || sourceForm.title} onChange={(event: ChangeEvent<HTMLInputElement>) => { updateField('knowledgeSourceName', event.target.value); updateField('title', event.target.value); }} required /></Field>
                  <Field label="Knowledge Source Type"><Input value={sourceForm.knowledgeSourceType || ''} onChange={(event: ChangeEvent<HTMLInputElement>) => updateField('knowledgeSourceType', event.target.value)} /></Field>
                  <Field label="Business Area"><Input value={sourceForm.businessArea || ''} onChange={(event: ChangeEvent<HTMLInputElement>) => updateField('businessArea', event.target.value)} /></Field>
                  <Field label="Owner"><Input value={sourceForm.owner || ''} onChange={(event: ChangeEvent<HTMLInputElement>) => updateField('owner', event.target.value)} placeholder="Select a SharePoint person" /></Field>
                  <Field label="Storage Location"><Input value={sourceForm.urllink || ''} onChange={(event: ChangeEvent<HTMLInputElement>) => updateField('urllink', event.target.value)} placeholder="SharePoint location" /></Field>
                  {textFields.map(([field, label]) => <Field key={field} label={label} wide><Textarea rows={4} value={sourceForm[field] || ''} onChange={(event: ChangeEvent<HTMLTextAreaElement>) => updateField(field, event.target.value)} /></Field>)}
                  <Field label="Attachments" wide>
                    <div className="space-y-4 rounded-lg border border-dashed p-4">
                      <div>
                        <p className="text-sm font-medium">SharePoint attachments</p>
                        <p className="text-sm text-muted-foreground">Review the selected source document, then choose one or more additional files to add.</p>
                      </div>
                      {selectedSource ? (
                        <div className="space-y-2">
                          <p className="text-sm font-semibold">Current SharePoint attachments</p>
                          <a className="flex items-center gap-2 rounded-md bg-muted p-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground" href={getSharePointItemUrl(selectedSource.id)} target="_blank" rel="noreferrer">
                            <Paperclip className="size-4 shrink-0" />
                            <span className="min-w-0 truncate">View attachments for {selectedSource.sourceID || selectedSource.title} in KnowledgeSources</span>
                          </a>
                          {selectedSource.urllink ? (
                            <a className="flex items-center gap-2 rounded-md border p-3 text-sm font-medium hover:bg-accent hover:text-accent-foreground" href={selectedSource.urllink} target="_blank" rel="noreferrer">
                              <FileText className="size-4 shrink-0" />
                              <span className="min-w-0 truncate">{getAttachmentName(selectedSource.urllink)}</span>
                            </a>
                          ) : null}
                          <p className="text-sm text-muted-foreground">The SharePoint item opens with its native attachment list, including files added to KS-01 and KS-02.</p>
                        </div>
                      ) : null}
                      <Input id="knowledge-attachments" type="file" multiple onChange={addAttachments} className="cursor-pointer" />
                      {attachments.length > 0 ? (
                        <div className="space-y-2" aria-live="polite">
                          <p className="text-sm font-semibold">New files to add to SharePoint ({attachments.length})</p>
                          {attachments.map((file: File) => (
                            <div key={`${file.name}-${file.size}-${file.lastModified}`} className="flex items-center justify-between gap-3 rounded-md bg-muted p-3 text-muted-foreground">
                              <span className="min-w-0 truncate text-sm"><Paperclip className="mr-2 inline size-4" />{file.name}</span>
                              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${file.name}`} onClick={() => removeAttachment(file)}><X className="size-4" /></Button>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </Field>
                  <div className="flex gap-3 md:col-span-2"><Button type="submit" disabled={isSavingSource}>{isSavingSource ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}Save</Button><Button type="button" variant="outline" onClick={() => { setSelectedSource(null); setSourceForm(emptySource); setAttachments([]); }}><X className="size-4" />Cancel</Button></div>
                </form>
              </CardContent>
            </Card>
          </div>
        <TabsContent value="microsoft-365">
          <Microsoft365KnowledgeWorkspace sources={sources} isLoading={sourcesQuery.isLoading} />
        </TabsContent>

        </TabsContent>

        <TabsContent value="mapping">
          <div className="space-y-6">
            <Card><CardHeader><CardTitle>Map Blueprint Question</CardTitle><CardDescription>Select a question and one or more knowledge sources.</CardDescription></CardHeader><CardContent className="grid gap-5 lg:grid-cols-2">
              <Field label="Question ID" required><Picker open={questionOpen} setOpen={setQuestionOpen} label={selectedQuestionID || 'Select a question'}><Input value={questionSearch} onChange={(event: ChangeEvent<HTMLInputElement>) => setQuestionSearch(event.target.value)} placeholder="Search Question ID" />{filteredQuestions.map((question: BlueprintQuestions) => <button className="w-full rounded-md p-2 text-left text-sm hover:bg-accent hover:text-accent-foreground" type="button" key={question.id} onClick={() => { setSelectedQuestionID(question.questionID || ''); setQuestionOpen(false); }}>{question.questionID}</button>)}</Picker></Field>
              <Field label="Knowledge Sources" required><Picker open={sourcePickerOpen} setOpen={setSourcePickerOpen} label={selectedSourceIDs.length ? `${selectedSourceIDs.length} selected` : 'Select knowledge sources'}><Input value={knowledgeSearch} onChange={(event: ChangeEvent<HTMLInputElement>) => setKnowledgeSearch(event.target.value)} placeholder="Search Source ID or title" />{pickerSources.map((source: KnowledgeSources) => { const id = source.sourceID || ''; const checked = selectedSourceIDs.includes(id); return <button disabled={!id} className="flex w-full items-center justify-between rounded-md p-2 text-left text-sm hover:bg-accent hover:text-accent-foreground" type="button" key={source.id} onClick={() => setSelectedSourceIDs((current: string[]) => checked ? current.filter((value: string) => value !== id) : [...current, id])}><span>{id} · {source.title}</span>{checked ? <Check className="size-4" /> : null}</button>; })}</Picker></Field>
              <Field label="Question Description" wide><Textarea readOnly rows={4} value={selectedQuestion?.questionDescription || selectedQuestion?.title || ''} /></Field>
              <div className="flex flex-wrap gap-2 lg:col-span-2">{selectedSourceIDs.map((id: string) => <Badge key={id} variant="secondary" className="gap-1">{id}<button type="button" aria-label={`Remove ${id}`} onClick={() => setSelectedSourceIDs((current: string[]) => current.filter((value: string) => value !== id))}><X className="size-3" /></button></Badge>)}</div>
            </CardContent></Card>

            {sourcesQuery.isLoading || questionsQuery.isLoading || mappingsQuery.isLoading ? <LoadingCards /> : (
              <div className="grid gap-4 lg:grid-cols-2">{mappedSources.map((source: KnowledgeSources) => <Card key={source.id} className="border-l-4 border-l-primary"><CardHeader><CardTitle>{source.sourceID} – {source.title}</CardTitle><CardDescription>{source.description || 'No description available.'}</CardDescription></CardHeader><CardContent className="space-y-4"><Detail label="Purpose" value={source.purpose} /><Detail label="Key topics covered" value={source.keyTopicsCovered} /><Detail label="Intended use" value={source.intendedUse} /><Detail label="Limitations" value={source.limitations} /><div><p className="mb-2 text-sm font-semibold">Supporting Documents</p>{source.urllink ? <a className="flex items-center gap-2 rounded-lg border p-3 text-sm font-medium hover:bg-accent hover:text-accent-foreground" href={source.urllink} target="_blank" rel="noreferrer"><Paperclip className="size-4" />Open supporting document</a> : <p className="text-sm text-muted-foreground">No supporting documents are available.</p>}</div></CardContent></Card>)}</div>

            )}
            <Button size="lg" disabled={!selectedQuestionID || selectedSourceIDs.length === 0 || isSavingMapping} onClick={saveMapping}>{isSavingMapping ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}Save Mapping</Button>


          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

const KNOWLEDGE_SOURCES_LIST_URL = 'https://arcadiso365.sharepoint.com/teams/BusinessIntelligenceData/Lists/KnowledgeSources';

function getSharePointItemUrl(id: number): string {
  return `${KNOWLEDGE_SOURCES_LIST_URL}/DispForm.aspx?ID=${encodeURIComponent(String(id))}`;
}

function getAttachmentName(url: string): string {
  try {
    const pathName = new URL(url).pathname;
    return decodeURIComponent(pathName.split('/').filter(Boolean).pop() || 'Open current attachment');
  } catch {
    return 'Open current attachment';
  }
}

function Field({ label, required, wide, children }: { label: string; required?: boolean; wide?: boolean; children: React.ReactNode }) { return <div className={wide ? 'space-y-2 md:col-span-2 lg:col-span-2' : 'space-y-2'}><Label>{label}{required ? ' *' : ''}</Label>{children}</div>; }
function Detail({ label, value }: { label: string; value?: string }) { return <div><p className="text-sm font-semibold">{label}</p><p className="text-sm text-muted-foreground">{value || 'Not provided.'}</p></div>; }
function LoadingCards() { return <div className="space-y-3" aria-hidden="true"><Skeleton className="h-24 w-full" /><Skeleton className="h-24 w-full" /><Skeleton className="h-24 w-full" /></div>; }
function Picker({ open, setOpen, label, children }: { open: boolean; setOpen: (open: boolean) => void; label: string; children: React.ReactNode }) { return <div className="relative"><Button type="button" variant="outline" className="w-full justify-between" onClick={() => setOpen(!open)}>{label}<ChevronDown className="size-4" /></Button>{open ? <div className="absolute z-30 mt-2 max-h-72 w-full space-y-1 overflow-y-auto rounded-lg border bg-popover p-2 text-popover-foreground shadow-xl">{children}</div> : null}</div>; }
