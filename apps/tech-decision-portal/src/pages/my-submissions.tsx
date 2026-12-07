import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDecisionFrameworkQuestionsList } from '@/generated/hooks';
import type { DecisionFrameworkQuestions } from '@/generated/models';
import {
  Search,
  FileEdit,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Calendar,
  DollarSign,
  Target,
  Layers,
  Filter,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const statusConfig: Record<string, { icon: typeof Clock; className: string; label: string }> = {
  pending: { icon: Clock, className: 'status-badge-pending', label: 'Pending' },
  submitted: { icon: CheckCircle2, className: 'status-badge-complete', label: 'Submitted' },
  'in progress': { icon: Layers, className: 'status-badge-progress', label: 'In Progress' },
  completed: { icon: CheckCircle2, className: 'status-badge-complete', label: 'Completed' },
  approved: { icon: CheckCircle2, className: 'status-badge-approved', label: 'Approved' },
  rejected: { icon: XCircle, className: 'status-badge-rejected', label: 'Rejected' },
};

type SubmissionRecord = {
  id: number;
  submissiontitle: string;
  submitterName: string;
  submissiondate: string;
  budgetneeded: number;
  strategicGoal: string;
  status: string;
};

const getValue = (record: DecisionFrameworkQuestions, ...keys: Array<keyof DecisionFrameworkQuestions>): string => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim().length > 0) return value.trim();
  }
  return '';
};

const parseBudgetValue = (value: string): number => {
  if (!value) return 0;
  if (value.toLowerCase().includes('more than $2 million')) return 2500000;
  if (value.toLowerCase().includes('$2 million or less')) return 2000000;
  if (value.toLowerCase().includes('more than $100,000')) return 150000;
  if (value.toLowerCase().includes('$100,000 or less')) return 100000;
  const parsed = Number(value.replace(/[^0-9.]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
};

const mapDecisionRecordToSubmission = (record: DecisionFrameworkQuestions): SubmissionRecord => {
  const capitalCost = getValue(record, 'field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology');
  const operationsCost = getValue(record, 'field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology');
  return {
    id: record.id,
    submissiontitle: record.title || getValue(record, 'field717DescribeTheProposedTechnologySolutionToTheStatedProblem') || `Decision Framework Record #${record.id}`,
    submitterName: 'GDOT user',
    submissiondate: new Date().toISOString(),
    budgetneeded: parseBudgetValue(capitalCost) + parseBudgetValue(operationsCost),
    strategicGoal: getValue(record, 'field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore') || '—',
    status: 'Submitted',
  };
};


export default function MySubmissionsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const { data: formRecords = [], isLoading } = useDecisionFrameworkQuestionsList({ orderBy: ['id desc'] });
  const submissions = formRecords.map((record: DecisionFrameworkQuestions) => mapDecisionRecordToSubmission(record));

  const filteredSubmissions = submissions.filter((s: SubmissionRecord) => {
    const matchesSearch = s.submissiontitle.toLowerCase().includes(search.toLowerCase()) ||
      s.submitterName.toLowerCase().includes(search.toLowerCase());
    const status = s.status.toLowerCase();
    const matchesStatus = statusFilter === 'all' || status.includes(statusFilter.toLowerCase());
    return matchesSearch && matchesStatus;
  });

  const getPhaseProgress = (submission: SubmissionRecord) => {
    const status = submission.status.toLowerCase();
    if (status.includes('approved') || status.includes('completed') || status.includes('submitted')) return { request: 100, scoping: 100, synopsis: 100 };
    if (status.includes('progress')) return { request: 100, scoping: 60, synopsis: 0 };
    return { request: 40, scoping: 0, synopsis: 0 };
  };

  return (
    <div className="min-h-full bg-[radial-gradient(ellipse_at_top_right,rgba(0,159,148,0.07),transparent_28rem),linear-gradient(180deg,#f8fbfd_0%,#f3f7fa_100%)] px-4 py-6 text-foreground sm:px-6 sm:py-8 lg:px-10">
      <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <Badge variant="secondary" className="mb-3 rounded-full border border-primary/10 bg-primary/[0.06] px-3 py-1 text-xs font-semibold tracking-wide text-primary">IDEA INTAKE</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl" style={{ fontFamily: 'var(--font-display)' }}>
            My Submissions
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">Track your technology ideas, review their progress, and return to a submission when you need to make changes.</p>
        </div>
        <Button className="h-11 shrink-0 rounded-xl px-5 shadow-sm shadow-primary/15" onClick={() => {
          sessionStorage.setItem('clearNewSubmission', 'true');
          navigate('/submit');
        }}>
          <FileEdit className="mr-2 size-4" />
          Submit an Idea
        </Button>
      </div>

      {/* Filters */}
      <Card className="overflow-hidden rounded-2xl border-border/70 bg-white/90 p-0 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px] sm:items-center">
            <div className="relative min-w-0">
              <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search submissions..."
                value={search}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
                className="h-12 w-full rounded-xl border-input/70 bg-background pl-10 shadow-none focus-visible:ring-primary/20"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-12 w-full rounded-xl border-border/70 bg-background">
                <Filter className="mr-2 size-4 text-muted-foreground" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Submissions List */}
      {isLoading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse rounded-2xl border-border/70 bg-white/90">
              <CardContent className="space-y-4 p-5 sm:p-6">
                <div className="mb-4 h-6 w-1/3 rounded-lg bg-muted" />
                <div className="h-4 w-2/3 rounded-lg bg-muted" />
                <div className="mt-6 grid grid-cols-3 gap-3">
                  <div className="h-2 rounded-full bg-muted" />
                  <div className="h-2 rounded-full bg-muted" />
                  <div className="h-2 rounded-full bg-muted" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredSubmissions.length === 0 ? (
        <Card className="rounded-2xl border-border/70 bg-white/90 shadow-sm">
          <CardContent className="p-8 text-center sm:p-12">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/[0.07] text-primary">
              <Layers className="size-7" />
            </div>
            <h3 className="mb-2 text-lg font-semibold">No submissions found</h3>
            <p className="mx-auto mb-5 max-w-md text-sm leading-6 text-muted-foreground">
              {search || statusFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Start by creating your first technology submission'}
            </p>
            <Button className="rounded-xl" onClick={() => {
              sessionStorage.setItem('clearNewSubmission', 'true');
              navigate('/submit');
            }}>
              <FileEdit className="mr-2 size-4" />
              Submit an Idea
            </Button>
          </CardContent>
        </Card>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid gap-4"
        >
          {filteredSubmissions.map((submission, idx) => {
            const status = submission.status.toLowerCase() || 'pending';
            const statusKey = Object.keys(statusConfig).find((k) => status.includes(k)) || 'pending';
            const config = statusConfig[statusKey];
            const StatusIcon = config.icon;
            const phaseProgress = getPhaseProgress(submission);

            return (
              <motion.div
                key={submission.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="group overflow-hidden rounded-2xl border-border/70 border-l-4 border-l-primary/35 bg-white/95 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/20 hover:border-l-primary hover:shadow-lg">
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex flex-col gap-5 lg:flex-row lg:gap-6">
                      {/* Main Info */}
                      <div className="min-w-0 flex-1 space-y-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <h3 className="break-words text-lg font-semibold leading-snug text-foreground sm:text-xl">{submission.submissiontitle}</h3>
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar className="size-3" />
                                {new Date(submission.submissiondate).toLocaleDateString()}
                              </span>
                              <span className="rounded-full bg-muted/70 px-2.5 py-0.5 text-xs font-medium">{submission.submitterName}</span>
                              {submission.budgetneeded > 0 && (
                                <span className="inline-flex items-center gap-1.5">
                                  <DollarSign className="size-3" />
                                  ${(submission.budgetneeded / 1000).toFixed(0)}K
                                </span>
                              )}
                              {submission.strategicGoal !== '—' && (
                                <span className="inline-flex min-w-0 items-start gap-1.5 leading-5">
                                  <Target className="size-3" />
                                  <span className="line-clamp-2">{submission.strategicGoal}</span>
                                </span>
                              )}
                            </div>
                          </div>
                          <Badge className={cn('status-badge w-fit shrink-0 rounded-full px-3 py-1', config.className)}>
                            <StatusIcon className="size-3" />
                            {submission.status || 'Submitted'}
                          </Badge>
                        </div>

                        {/* Phase Progress */}
                        <div className="grid grid-cols-1 gap-3 rounded-xl bg-muted/25 p-3 sm:grid-cols-3 sm:gap-4 sm:p-4">
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-muted-foreground">Request</span>
                              <span className="text-foreground">{phaseProgress.request}%</span>
                            </div>
                            <Progress value={phaseProgress.request} className="h-2 rounded-full bg-border/50" />
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-muted-foreground">Scoping</span>
                              <span className="text-foreground">{phaseProgress.scoping}%</span>
                            </div>
                            <Progress value={phaseProgress.scoping} className="h-2 rounded-full bg-border/50" />
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-muted-foreground">Synopsis</span>
                              <span className="text-foreground">{phaseProgress.synopsis}%</span>
                            </div>
                            <Progress value={phaseProgress.synopsis} className="h-2 rounded-full bg-border/50" />
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 lg:w-36 lg:flex-col lg:justify-center">
                        <Button variant="outline" className="h-10 flex-1 rounded-xl border-border/80 bg-white hover:border-primary/30 hover:bg-primary/[0.03]" asChild>
                          <Link to={`/submit?edit=${submission.id}`}>
                            View Form
                            <ArrowRight className="ml-2 size-4" />
                          </Link>
                        </Button>
                        <Button variant="secondary" className="h-10 flex-1 rounded-xl" asChild>
                          <Link to={`/submit?edit=${submission.id}`}>
                            <FileEdit className="mr-2 size-4" />
                            Edit
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}
      </div>
    </div>
  );
}
