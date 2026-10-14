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
    submissiontitle: record.title || getValue(record, 'field717DescribeTheProposedTechnologySolutionToTheStatedProblem', 'describeTheProposedTechnologySolutionToTheStatedProblem') || `Decision Framework Record #${record.id}`,
    submitterName: getValue(record, 'emailID') || 'GDOT user',
    submissiondate: record.modified || new Date().toISOString(),
    budgetneeded: parseBudgetValue(capitalCost) + parseBudgetValue(operationsCost),
    strategicGoal: getValue(record, 'field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore', 'whichOfGDOTsGoalsDoesThisSolutionAlignWith') || '—',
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
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            My Submissions
          </h1>
          <p className="text-muted-foreground">Track and manage your technology submissions</p>
        </div>
        <Button onClick={() => {
          sessionStorage.setItem('clearNewSubmission', 'true');
          navigate('/submit');
        }}>
          <FileEdit className="mr-2 size-4" />
          New Submission
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search submissions..."
                value={search}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="mr-2 size-4" />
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
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-6 w-1/3 bg-muted rounded mb-4" />
                <div className="h-4 w-2/3 bg-muted rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredSubmissions.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Layers className="size-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="font-semibold text-lg mb-2">No submissions found</h3>
            <p className="text-muted-foreground mb-4">
              {search || statusFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Start by creating your first technology submission'}
            </p>
            <Button onClick={() => {
              sessionStorage.setItem('clearNewSubmission', 'true');
              navigate('/submit');
            }}>
              <FileEdit className="mr-2 size-4" />
              Create Submission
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
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row gap-6">
                      {/* Main Info */}
                      <div className="flex-1 space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="font-semibold text-lg">{submission.submissiontitle}</h3>
                            <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar className="size-3" />
                                {new Date(submission.submissiondate).toLocaleDateString()}
                              </span>
                              <span>{submission.submitterName}</span>
                              {submission.budgetneeded > 0 && (
                                <span className="flex items-center gap-1">
                                  <DollarSign className="size-3" />
                                  ${(submission.budgetneeded / 1000).toFixed(0)}K
                                </span>
                              )}
                              {submission.strategicGoal !== '—' && (
                                <span className="flex items-center gap-1">
                                  <Target className="size-3" />
                                  {submission.strategicGoal}
                                </span>
                              )}
                            </div>
                          </div>
                          <Badge className={cn('status-badge', config.className)}>
                            <StatusIcon className="size-3" />
                            {submission.status || 'Submitted'}
                          </Badge>
                        </div>

                        {/* Phase Progress */}
                        <div className="grid grid-cols-3 gap-4">
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Request</span>
                              <span className="font-medium">{phaseProgress.request}%</span>
                            </div>
                            <Progress value={phaseProgress.request} className="h-1.5" />
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Scoping</span>
                              <span className="font-medium">{phaseProgress.scoping}%</span>
                            </div>
                            <Progress value={phaseProgress.scoping} className="h-1.5" />
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Synopsis</span>
                              <span className="font-medium">{phaseProgress.synopsis}%</span>
                            </div>
                            <Progress value={phaseProgress.synopsis} className="h-1.5" />
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex lg:flex-col gap-2 lg:w-32">
                        <Button variant="outline" className="flex-1" asChild>
                          <Link to={`/submit?edit=${submission.id}`}>
                            View Form
                            <ArrowRight className="ml-2 size-4" />
                          </Link>
                        </Button>
                        <Button variant="secondary" className="flex-1" asChild>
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
  );
}
