import { useMemo, useState, type ChangeEvent } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { DatabaseZap, RefreshCw, Save } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useDecisionFrameworkQuestionsList, useUpdateDecisionFrameworkQuestions } from '@/generated/hooks';
import type { DecisionFrameworkQuestions } from '@/generated/models';

export default function SharePointUpdateTestPage() {
  const { data: records = [], isLoading, isFetching, refetch } = useDecisionFrameworkQuestionsList({ orderBy: ['id desc'] });
  const updateRecord = useUpdateDecisionFrameworkQuestions();
  const [selectedRecordId, setSelectedRecordId] = useState('none');
  const [title, setTitle] = useState('');
  const [office, setOffice] = useState('');
  const [problem, setProblem] = useState('');

  const sortedRecords = useMemo(() => [...records].sort((first: DecisionFrameworkQuestions, second: DecisionFrameworkQuestions) => Number(second.id ?? 0) - Number(first.id ?? 0)), [records]);
  const selectedRecord = sortedRecords.find((record: DecisionFrameworkQuestions) => String(record.id) === selectedRecordId);

  const handleRecordChange = (recordId: string): void => {
    setSelectedRecordId(recordId);
    if (recordId === 'none') {
      setTitle('');
      setOffice('');
      setProblem('');
      return;
    }

    const record = sortedRecords.find((item: DecisionFrameworkQuestions) => String(item.id) === recordId);
    if (!record) return;
    setTitle(record.title ?? '');
    setOffice(record.field112OfficeOfRequester ?? '');
    setProblem(record.field213WhatIsTheTransportationProblemYouAreTryingToSolve ?? '');
  };

  const handleUpdate = async (): Promise<void> => {
    if (!selectedRecord || selectedRecordId === 'none') {
      toast.error('Select a SharePoint record to update.');
      return;
    }

    try {
      await updateRecord.mutateAsync({
        id: selectedRecordId,
        changedFields: {
          title: title.trim() || 'Untitled update test',
          field112OfficeOfRequester: office,
          field213WhatIsTheTransportationProblemYouAreTryingToSolve: problem,
        },
      });
      await refetch();
      toast.success('SharePoint record updated.');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Could not update SharePoint record.');
    }
  };

  return (
    <div className="bg-background px-5 py-6 text-foreground lg:px-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: 'easeOut' as const }} className="mx-auto max-w-5xl space-y-6">
        <Card className="border-2 border-primary bg-card text-card-foreground shadow-xl">
          <CardHeader className="bg-primary text-primary-foreground">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <DatabaseZap className="size-6" />
                </div>
                <div>
                  <CardTitle className="text-2xl text-primary-foreground">SharePoint Update Test</CardTitle>
                  <CardDescription className="text-primary-foreground">Isolated screen for testing generated service-layer updates only.</CardDescription>
                </div>
              </div>
              <Badge variant="secondary" className="bg-accent text-accent-foreground">DecisionFrameworkQuestions</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 p-6">
            <Alert variant="destructive">
              <AlertTitle>Manual SharePoint write</AlertTitle>
              <AlertDescription>
                Updating a record changes the configured decision framework list. Choose a test record and confirm the field values before submitting.
              </AlertDescription>
            </Alert>
            <div className="grid gap-3 md:grid-cols-[1fr_auto]">
              <Select value={selectedRecordId} onValueChange={handleRecordChange} disabled={isLoading || sortedRecords.length === 0}>
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Select a SharePoint record" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select a SharePoint record</SelectItem>
                  {sortedRecords.filter((record: DecisionFrameworkQuestions) => record.id !== undefined && record.id !== null).map((record: DecisionFrameworkQuestions) => (
                    <SelectItem key={record.id} value={String(record.id)}>{record.title?.trim() || `Untitled record #${record.id}`}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={() => void refetch()} disabled={isFetching || updateRecord.isPending}>
                <RefreshCw className="mr-2 size-4" />
                {isFetching ? 'Refreshing...' : 'Refresh'}
              </Button>
            </div>

            <div className="grid gap-5 rounded-xl border bg-card p-5 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="update-test-title">Title</Label>
                <Input id="update-test-title" value={title} onChange={(event: ChangeEvent<HTMLInputElement>) => setTitle(event.target.value)} className="bg-background" placeholder="Updated title" />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="update-test-office">Office of requester</Label>
                <Input id="update-test-office" value={office} onChange={(event: ChangeEvent<HTMLInputElement>) => setOffice(event.target.value)} className="bg-background" placeholder="Updated office" />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="update-test-problem">Transportation problem</Label>
                <Textarea id="update-test-problem" value={problem} onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setProblem(event.target.value)} className="min-h-36 bg-background" placeholder="Updated problem statement" />
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-xl bg-muted p-4 text-muted-foreground md:flex-row md:items-center md:justify-between">
              <p className="text-sm">This page calls useUpdateDecisionFrameworkQuestions, then refreshes the list after SharePoint confirms the update.</p>
              <Button onClick={handleUpdate} disabled={selectedRecordId === 'none' || updateRecord.isPending}>
                <Save className="mr-2 size-4" />
                {updateRecord.isPending ? 'Updating...' : 'Update SharePoint'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
