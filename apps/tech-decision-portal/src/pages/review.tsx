import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { useUpdateDecisionFrameworkQuestions } from '@/generated/hooks';
import { useLiveDecisionFrameworkQuestions } from '@/hooks/use-live-decision-framework-questions';
import type { DecisionFrameworkQuestions } from '@/generated/models';
import { ArrowLeft, BarChart3, CheckCircle2, Clock, Eye, FileText, Search, ShieldAlert, TrendingUp, XCircle } from 'lucide-react';
import { toast } from 'sonner';

type GovernanceRecord = DecisionFrameworkQuestions;
type StatusKey = 'Draft' | 'In Review' | 'Approved' | 'Rejected';
type RiskKey = 'Low' | 'Medium' | 'High';
type PriorityKey = 'Low' | 'Medium' | 'High';

const statusKeys: StatusKey[] = ['Draft', 'In Review', 'Approved', 'Rejected'];
const riskKeys: RiskKey[] = ['Low', 'Medium', 'High'];
const priorityKeys: PriorityKey[] = ['Low', 'Medium', 'High'];

const chartConfig = {
  value: { label: 'Records', color: 'var(--chart-1)' },
  draft: { label: 'Draft', color: 'var(--chart-2)' },
  review: { label: 'In Review', color: 'var(--chart-1)' },
  approved: { label: 'Approved', color: 'var(--chart-3)' },
  rejected: { label: 'Rejected', color: 'var(--chart-5)' },
} satisfies ChartConfig;

const getText = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return '';
};

const recordSearchText = (record: GovernanceRecord): string => Object.values(record).map((value: unknown) => getText(value).toLowerCase()).join(' ');

const includesAny = (record: GovernanceRecord, words: string[]): boolean => {
  const source = recordSearchText(record);
  return words.some((word: string) => source.includes(word.toLowerCase()));
};

const getAnswer = (record: GovernanceRecord, key: keyof GovernanceRecord): string => getText(record[key]).trim();

const hasMeaningfulAnswer = (value: unknown): boolean => {
  const text = getText(value).trim();
  return text.length > 0 && !['no answer provided', 'not applicable', 'n/a'].includes(text.toLowerCase());
};

const getStatus = (record: GovernanceRecord): StatusKey => {
  const submittedSignals = [record.title, record.field213WhatIsTheTransportationProblemYouAreTryingToSolve, record.field717DescribeTheProposedTechnologySolutionToTheStatedProblem];
  const answeredCount = getAnsweredCount(record);
  if (includesAny(record, ['rejected', 'do not proceed', 'not approved'])) return 'Rejected';
  if (includesAny(record, ['approved', 'funding secured', 'complete'])) return 'Approved';
  if (answeredCount >= 40 || submittedSignals.some((value: unknown) => hasMeaningfulAnswer(value))) return 'In Review';
  return 'Draft';
};

const getRisk = (record: GovernanceRecord): RiskKey => {
  const riskRegister = getAnswer(record, 'field78328DevelopARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To327');
  const legalRisk = getAnswer(record, 'field3736aIfYesWhatRisksHaveBeenIdentified');
  const cyberPlan = getAnswer(record, 'field49311aIfNoIsThereAPlanToExpandCybersecurityForThisDeploymentScore');
  const combined = `${riskRegister} ${legalRisk} ${cyberPlan}`.toLowerCase();
  if (combined.includes('high') || combined.includes('critical') || combined.includes('major') || combined.includes('severe')) return 'High';
  if (combined.includes('low') || combined.includes('minor') || combined.includes('minimal')) return 'Low';
  if (hasMeaningfulAnswer(combined)) return 'Medium';
  return 'Medium';
};

const getPriority = (record: GovernanceRecord): PriorityKey => {
  const funding = getAnswer(record, 'field1118cDoYouAlreadyHaveAFundingSourceIdentified').toLowerCase();
  const goals = getAnswer(record, 'field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore').toLowerCase();
  const benefits = getAnswer(record, 'field1923WhatTypesOfBenefitsWouldThisTechnologyProvide').toLowerCase();
  if (funding.includes('secured') || goals.includes('safety') || benefits.includes('safety') || benefits.includes('compliance')) return 'High';
  if (funding.includes('unknown') || funding.includes('future') || benefits.includes('minor')) return 'Low';
  return 'Medium';
};

const getCategory = (record: GovernanceRecord): string => {
  const classification = getAnswer(record, 'field13110IsTheSolutionClassifiedAsTransportationTechnologyOrBusinessTechnology');
  const components = getAnswer(record, 'field1722WhichTechnologyComponentsDoesTheTechnologySolutionInclude');
  if (classification) return classification;
  if (components) return components.split(/[;,]/)[0]?.trim() || 'Technology';
  if (includesAny(record, ['ai', 'copilot', 'machine learning'])) return 'AI Components';
  if (includesAny(record, ['data', 'dashboard', 'analytics'])) return 'Data & Analytics';
  if (includesAny(record, ['security', 'cyber'])) return 'Security';
  if (includesAny(record, ['integration', 'api'])) return 'Integration';
  return 'Technology';
};

const getTitle = (record: GovernanceRecord): string => record.title || record.field717DescribeTheProposedTechnologySolutionToTheStatedProblem || `Assessment ${record.id}`;

const getAnsweredCount = (record: GovernanceRecord): number => Object.entries(record).filter(([key, value]: [string, unknown]) => !['id', 'modified', 'emailID'].includes(key) && hasMeaningfulAnswer(value)).length;

const countBy = <T extends string>(records: GovernanceRecord[], keys: T[], getter: (record: GovernanceRecord) => T): Record<T, number> => {
  return records.reduce((acc: Record<T, number>, record: GovernanceRecord) => {
    const key = getter(record);
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, keys.reduce((acc: Record<T, number>, key: T) => ({ ...acc, [key]: 0 }), {} as Record<T, number>));
};

const statusBadgeVariant = (status: StatusKey): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (status === 'Rejected') return 'destructive';
  if (status === 'Approved') return 'default';
  if (status === 'In Review') return 'outline';
  return 'secondary';
};

const withDecisionTag = (title: string, decision: 'Approved' | 'Rejected'): string => {
  const cleanedTitle = title.replace(/^\[(Approved|Rejected|In Review|Draft)\]\s*/i, '').trim();
  return `[${decision}] ${cleanedTitle || 'Assessment'}`;
};

export default function ReviewPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusKey | 'All'>('All');
  const [selectedRecord, setSelectedRecord] = useState<GovernanceRecord | null>(null);
  const { data: records = [], isLoading, isFetching, isError, error } = useLiveDecisionFrameworkQuestions();
  const updateQuestionaire = useUpdateDecisionFrameworkQuestions();

  const handleGovernanceDecision = (record: GovernanceRecord, decision: 'Approved' | 'Rejected'): void => {
    updateQuestionaire.mutate(
      {
        id: String(record.id),
        changedFields: { title: withDecisionTag(getTitle(record), decision) },
      },
      {
        onSuccess: (updatedRecord: GovernanceRecord) => {
          setSelectedRecord(updatedRecord);
          toast.success(`Assessment ${decision.toLowerCase()}.`);
        },
        onError: (error: unknown) => {
          toast.error(error instanceof Error ? error.message : 'Unable to update assessment decision.');
        },
      },
    );
  };

  const filteredRecords = useMemo(() => records.filter((record: GovernanceRecord) => {
    const matchesSearch = searchTerm.trim().length === 0 || recordSearchText(record).includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || getStatus(record) === statusFilter;
    return matchesSearch && matchesStatus;
  }), [records, searchTerm, statusFilter]);

  const statusCounts = countBy(records, statusKeys, getStatus);
  const riskCounts = countBy(records, riskKeys, getRisk);
  const priorityCounts = countBy(records, priorityKeys, getPriority);
  const approvedCount = statusCounts.Approved;
  const inReviewCount = statusCounts['In Review'];
  const completionRate = records.length > 0 ? Math.round((approvedCount / records.length) * 100) : 0;
  const averageAnswered = records.length > 0 ? Math.round(records.reduce((sum: number, record: GovernanceRecord) => sum + getAnsweredCount(record), 0) / records.length) : 0;
  const actionQueue = statusCounts.Draft + inReviewCount + riskCounts.High;

  const statusData = statusKeys.map((status: StatusKey) => ({ status, value: statusCounts[status] }));
  const riskData = riskKeys.map((risk: RiskKey) => ({ risk, value: riskCounts[risk] }));
  const categoryData = Array.from(new Set(records.map((record: GovernanceRecord) => getCategory(record))))
    .map((category: string) => ({ category, value: records.filter((record: GovernanceRecord) => getCategory(record) === category).length }))
    .sort((a: { category: string; value: number }, b: { category: string; value: number }) => b.value - a.value)
    .slice(0, 6);
  const upcomingApprovals = records.filter((record: GovernanceRecord) => getStatus(record) === 'In Review' || getPriority(record) === 'High').slice(0, 5);

  const kpis = [
    { label: 'Total assessments', value: isLoading ? '—' : records.length.toString(), icon: FileText, detail: 'Live records loaded' },
    { label: 'Pending actions', value: isLoading ? '—' : actionQueue.toString(), icon: Clock, detail: 'Draft, review, or high risk' },
    { label: 'Approval signal', value: isLoading ? '—' : `${completionRate}%`, icon: TrendingUp, detail: `${approvedCount} with approval signals` },
    { label: 'Completeness', value: isLoading ? '—' : averageAnswered.toString(), icon: BarChart3, detail: 'Avg answered fields' },
  ];

  return (
    <div className="space-y-6 p-6 lg:p-8">
      {isLoading || isFetching ? (
        <p className="text-sm text-muted-foreground" role="status">
          {isLoading ? 'Loading live SharePoint assessments...' : 'Refreshing SharePoint data...'}
        </p>
      ) : null}
      {isError ? (
        <p role="alert" className="text-sm text-destructive">
          {error instanceof Error ? error.message : 'Unable to load SharePoint assessments.'}
        </p>
      ) : null}
      <section className="overflow-hidden rounded-2xl bg-primary text-primary-foreground shadow-xl">
        <div className="grid gap-6 p-6 lg:grid-cols-[1.5fr_1fr] lg:p-8">
          <div className="space-y-5">
            <Button variant="secondary" onClick={() => navigate('/')} className="w-fit">
              <ArrowLeft className="mr-2 size-4" />
              Back to Home
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Governance & Executive Oversight</h1>
              <p className="mt-2 max-w-3xl text-primary-foreground">Executive view of assessment demand, review status, risk exposure, category mix, and pending governance actions from live questionnaire records.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-primary-foreground p-4 text-foreground">
                <p className="text-sm font-medium">Current queue</p>
                <p className="text-2xl font-bold">{statusCounts.Draft + inReviewCount}</p>
              </div>
              <div className="rounded-xl bg-accent p-4 text-accent-foreground">
                <p className="text-sm font-medium">Needs attention</p>
                <p className="text-2xl font-bold">{riskCounts.High}</p>
              </div>
              <div className="rounded-xl bg-secondary p-4 text-secondary-foreground">
                <p className="text-sm font-medium">High priority</p>
                <p className="text-2xl font-bold">{priorityCounts.High}</p>
              </div>
            </div>
          </div>
          <Card className="bg-card text-card-foreground">
            <CardHeader>
              <CardTitle>Executive snapshot</CardTitle>
              <CardDescription>Live summary for leadership review.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-muted p-4 text-muted-foreground">
                <span className="font-medium text-foreground">Assessments reviewed</span>
                <Badge variant="default">{approvedCount}</Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-muted p-4 text-muted-foreground">
                <span className="font-medium text-foreground">Records displayed</span>
                <Badge variant="secondary">{filteredRecords.length}</Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-muted p-4 text-muted-foreground">
                <span className="font-medium text-foreground">Risk watchlist</span>
                <Badge variant="destructive">{riskCounts.High}</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi: { label: string; value: string; icon: typeof FileText; detail: string }) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{kpi.label}</p>
                    <p className="text-3xl font-bold">{kpi.value}</p>
                    <p className="text-xs text-muted-foreground">{kpi.detail}</p>
                  </div>
                  <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <Icon className="size-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Status pipeline</CardTitle>
            <CardDescription>Draft, review, approved, and rejected assessment counts.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="min-h-[260px] w-full">
              <BarChart accessibilityLayer data={statusData}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="status" tickLine={false} axisLine={false} tickMargin={10} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="value" radius={6}>
                  {statusData.map((entry: { status: StatusKey; value: number }) => (
                    <Cell key={entry.status} fill={entry.status === 'Approved' ? 'var(--chart-3)' : entry.status === 'Rejected' ? 'var(--chart-5)' : entry.status === 'In Review' ? 'var(--chart-1)' : 'var(--chart-2)'} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Risk distribution</CardTitle>
            <CardDescription>Relative exposure across submitted records.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="min-h-[260px] w-full">
              <PieChart accessibilityLayer>
                <ChartTooltip content={<ChartTooltipContent nameKey="risk" />} />
                <Pie data={riskData} dataKey="value" nameKey="risk" innerRadius={58} outerRadius={88} paddingAngle={3}>
                  {riskData.map((entry: { risk: RiskKey; value: number }) => (
                    <Cell key={entry.risk} fill={entry.risk === 'High' ? 'var(--chart-5)' : entry.risk === 'Medium' ? 'var(--chart-2)' : 'var(--chart-3)'} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Technology categories</CardTitle>
            <CardDescription>Top categories from assessment records.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {categoryData.length === 0 ? <div className="rounded-lg bg-muted p-6 text-center text-muted-foreground">No category data available.</div> : categoryData.map((item: { category: string; value: number }) => (
              <div key={item.category} className="space-y-2 rounded-xl border bg-card p-3 text-card-foreground">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{item.category}</span>
                  <Badge variant="secondary">{item.value}</Badge>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted" aria-label={`${item.category} ${item.value}`}>
                  <div className="h-full rounded-full bg-primary" style={{ width: `${records.length > 0 ? (item.value / records.length) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Priority distribution</CardTitle>
            <CardDescription>Action urgency across the portfolio.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {priorityKeys.map((priority: PriorityKey) => (
              <div key={priority} className="flex items-center justify-between rounded-xl bg-muted p-4 text-muted-foreground">
                <span className="font-medium text-foreground">{priority}</span>
                <Badge variant={priority === 'High' ? 'default' : 'secondary'}>{priorityCounts[priority]}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Approval pipeline</CardTitle>
            <CardDescription>Upcoming approvals and pending actions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingApprovals.length === 0 ? <div className="rounded-lg bg-muted p-6 text-center text-muted-foreground">No pending approval actions.</div> : upcomingApprovals.map((record: GovernanceRecord) => (
              <button key={record.id} type="button" onClick={() => setSelectedRecord(record)} className="w-full rounded-xl border bg-card p-3 text-left text-card-foreground shadow-sm transition hover:border-primary">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{getTitle(record)}</p>
                    <p className="text-sm text-muted-foreground">{getCategory(record)} • {getAnsweredCount(record)} answered</p>
                  </div>
                  <ShieldAlert className="size-5 shrink-0 text-foreground" />
                </div>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Recent submissions</CardTitle>
              <CardDescription>Search, filter, and drill into individual assessment records.</CardDescription>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm text-foreground sm:w-72"
                  value={searchTerm}
                  onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(event.target.value)}
                  placeholder="Search records"
                />
              </div>
              <select
                className="h-10 rounded-md border bg-background px-3 text-sm text-foreground"
                value={statusFilter}
                onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setStatusFilter(event.target.value as StatusKey | 'All')}
              >
                <option value="All">All statuses</option>
                {statusKeys.map((status: StatusKey) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="rounded-lg bg-muted p-8 text-center text-muted-foreground">Loading records...</div>
          ) : filteredRecords.length === 0 ? (
            <div className="rounded-lg bg-muted p-8 text-center text-muted-foreground">No records match the current filters.</div>
          ) : (
            <div className="overflow-hidden rounded-xl border">
              {filteredRecords.slice(0, 15).map((record: GovernanceRecord) => {
                const status = getStatus(record);
                return (
                  <div key={record.id} className="grid gap-3 border-b bg-card p-4 text-card-foreground last:border-b-0 lg:grid-cols-[1.4fr_0.8fr_0.8fr_auto] lg:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-semibold">{getTitle(record)}</h3>
                        <Badge variant={statusBadgeVariant(status)}>{status}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{getText(record.field213WhatIsTheTransportationProblemYouAreTryingToSolve) || 'No problem statement provided'}</p>
                      <p className="text-xs text-muted-foreground">{getAnsweredCount(record)} answered</p>
                    </div>
                    <p className="text-sm text-muted-foreground">{getCategory(record)}</p>
                    <p className="text-sm text-muted-foreground">Risk {getRisk(record)} • Priority {getPriority(record)}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" onClick={() => setSelectedRecord(record)}>
                        <Eye className="mr-2 size-4" />
                        View details
                      </Button>
                      <Button onClick={() => handleGovernanceDecision(record, 'Approved')} disabled={updateQuestionaire.isPending}>
                        <CheckCircle2 className="mr-2 size-4" />
                        Approve
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedRecord ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-6">
          <Card className="max-h-[85vh] w-full max-w-5xl overflow-auto shadow-xl">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle>{getTitle(selectedRecord)}</CardTitle>
                  <CardDescription>Assessment drill-down with available questions and answers.</CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => handleGovernanceDecision(selectedRecord, 'Approved')} disabled={updateQuestionaire.isPending}>
                    <CheckCircle2 className="mr-2 size-4" />
                    Approve
                  </Button>
                  <Button variant="destructive" onClick={() => handleGovernanceDecision(selectedRecord, 'Rejected')} disabled={updateQuestionaire.isPending}>
                    <XCircle className="mr-2 size-4" />
                    Reject
                  </Button>
                  <Button variant="outline" onClick={() => setSelectedRecord(null)}>Close</Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-4">
                <div className="rounded-xl bg-primary p-4 text-primary-foreground"><p className="text-sm font-medium">Status</p><p className="text-xl font-bold">{getStatus(selectedRecord)}</p></div>
                <div className="rounded-xl bg-accent p-4 text-accent-foreground"><p className="text-sm font-medium">Risk</p><p className="text-xl font-bold">{getRisk(selectedRecord)}</p></div>
                <div className="rounded-xl bg-secondary p-4 text-secondary-foreground"><p className="text-sm font-medium">Priority</p><p className="text-xl font-bold">{getPriority(selectedRecord)}</p></div>
                <div className="rounded-xl bg-muted p-4 text-muted-foreground"><p className="text-sm font-medium text-foreground">Answered</p><p className="text-xl font-bold text-foreground">{getAnsweredCount(selectedRecord)}</p></div>
              </div>
              {Object.entries(selectedRecord).filter(([, value]: [string, unknown]) => getText(value).trim().length > 0).map(([key, value]: [string, unknown]) => (
                <div key={key} className="rounded-lg bg-muted p-4 text-muted-foreground">
                  <p className="text-sm font-semibold text-foreground">{key}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{getText(value)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
