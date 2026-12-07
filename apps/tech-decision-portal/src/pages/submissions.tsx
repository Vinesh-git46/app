import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { SHAREPOINT_LIST_ITEMS_QUERY_KEY } from '@/api/sharepointApi';
import { getAllSubmissions } from '@/services/submissionService';
import { toast } from 'sonner';
import {
  Search,
  Download,
  Eye,
  Filter,
  ArrowUpDown,
  Calendar,
  DollarSign,
  User,
  Target,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DecisionFrameworkQuestions } from '@/generated/models';

type SubmissionRecord = {
  record: DecisionFrameworkQuestions;
  id: number;
  submissiontitle: string;
  submitterName: string;
  submissiondate: string;
  budgetneeded: number;
  totalbenefits: number;
  strategicGoal: string;
  overallrisk: string;
  status: string;
  schedulesummary: string;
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
  const benefits = getValue(record, 'field1923WhatTypesOfBenefitsWouldThisTechnologyProvide');
  return {
    record,
    id: record.id,
    submissiontitle: record.title || getValue(record, 'field717DescribeTheProposedTechnologySolutionToTheStatedProblem') || `Decision Framework Record #${record.id}`,
    submitterName: 'GDOT user',
    submissiondate: new Date().toISOString(),
    budgetneeded: parseBudgetValue(capitalCost) + parseBudgetValue(operationsCost),
    totalbenefits: benefits ? benefits.split(/;|,/).filter((item: string) => item.trim().length > 0).length * 250000 : 0,
    strategicGoal: getValue(record, 'field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore') || '—',
    overallrisk: getValue(record, 'field78328DevelopARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To327') ? 'Risk register provided' : 'Pending risk review',
    status: 'Submitted',
    schedulesummary: getValue(record, 'field3132WhatIsTheEstimatedTimelineForImplementationpotentialStartDateAndOverallDurationAnticipatedFromApprovalThroughToDeployment') || '—',
  };
};

export default function SubmissionsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<keyof SubmissionRecord>('submissiondate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionRecord | null>(null);

  const {
    data: formRecords = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: SHAREPOINT_LIST_ITEMS_QUERY_KEY,
    queryFn: () => getAllSubmissions(),
  });
  const submissions = formRecords.map((record: DecisionFrameworkQuestions) => mapDecisionRecordToSubmission(record));

  const filteredSubmissions = submissions
    .filter((s: SubmissionRecord) => {
      const matchesSearch = s.submissiontitle.toLowerCase().includes(search.toLowerCase()) ||
        s.submitterName.toLowerCase().includes(search.toLowerCase());
      const status = s.status.toLowerCase() || 'pending';
      const matchesStatus = statusFilter === 'all' || status.includes(statusFilter.toLowerCase());
      return matchesSearch && matchesStatus;
    })
    .sort((a: SubmissionRecord, b: SubmissionRecord) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return 0;
    });

  const handleSort = (field: keyof SubmissionRecord) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const escapeHtml = (value: unknown): string => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const handleDownloadSynopsis = (submission: SubmissionRecord): void => {
    void (async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/api/reports/synopsis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: submission.submissiontitle,
            submission_id: submission.id,
            record: submission.record,
          }),
        });
        if (!response.ok) {
          const detail = await response.json().catch(() => null);
          throw new Error(detail?.detail || 'Could not generate the Synopsis Report.');
        }
        const blob = await response.blob();
        const disposition = response.headers.get('Content-Disposition') ?? '';
        const nameMatch = disposition.match(/filename="([^"]+)"/);
        const fileName = nameMatch?.[1] || 'synopsis-report.docx';
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = fileName;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);
        toast.success('Synopsis Report downloaded from the Word template.');
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not generate the Synopsis Report.');
      }
    })();
  };

  const getStatusBadgeClass = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('approved')) return 'status-badge-approved';
    if (s.includes('completed')) return 'status-badge-complete';
    if (s.includes('progress')) return 'status-badge-progress';
    if (s.includes('rejected')) return 'status-badge-rejected';
    return 'status-badge-pending';
  };

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            All Submissions
          </h1>
          <p className="text-muted-foreground">Review and manage technology submissions</p>
        </div>
        <Button variant="outline">
          <Download className="mr-2 size-4" />
          Export
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Submissions</p>
            <p className="text-2xl font-bold">{submissions.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Budget</p>
            <p className="text-2xl font-bold">
              ${(submissions.reduce((acc: number, s: SubmissionRecord) => acc + (s.budgetneeded || 0), 0) / 1000000).toFixed(1)}M
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Projected Benefits</p>
            <p className="text-2xl font-bold text-chart-3">
              ${(submissions.reduce((acc: number, s: SubmissionRecord) => acc + (s.totalbenefits || 0), 0) / 1000000).toFixed(1)}M
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Pending Review</p>
            <p className="text-2xl font-bold text-chart-4">
              {submissions.filter((s: SubmissionRecord) => s.status.toLowerCase().includes('pending')).length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search by title or submitter..."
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

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="-ml-3 h-auto p-1"
                    onClick={() => handleSort('submissiontitle')}
                  >
                    Title
                    <ArrowUpDown className="ml-1 size-3" />
                  </Button>
                </TableHead>
                <TableHead>Submitter</TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="-ml-3 h-auto p-1"
                    onClick={() => handleSort('submissiondate')}
                  >
                    Date
                    <ArrowUpDown className="ml-1 size-3" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="-ml-3 h-auto p-1"
                    onClick={() => handleSort('budgetneeded')}
                  >
                    Budget
                    <ArrowUpDown className="ml-1 size-3" />
                  </Button>
                </TableHead>
                <TableHead>Strategic Goal</TableHead>
                <TableHead>Risk</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center">
                    Loading submissions...
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <span>{error instanceof Error ? error.message : 'Could not load SharePoint submissions.'}</span>
                      <Button variant="outline" size="sm" onClick={() => void refetch()}>
                        Retry
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredSubmissions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center">
                    No submissions found
                  </TableCell>
                </TableRow>
              ) : (
                filteredSubmissions.map((submission: SubmissionRecord) => (
                  <TableRow key={submission.id}>
                    <TableCell className="font-medium max-w-[200px] truncate">
                      {submission.submissiontitle}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="size-6 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="size-3 text-primary" />
                        </div>
                        <span className="text-sm">{submission.submitterName}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Calendar className="size-3" />
                        {new Date(submission.submissiondate).toLocaleDateString()}
                      </div>
                    </TableCell>
                    <TableCell>
                      {submission.budgetneeded ? (
                        <div className="flex items-center gap-1 text-sm">
                          <DollarSign className="size-3 text-muted-foreground" />
                          {(submission.budgetneeded / 1000).toFixed(0)}K
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {submission.strategicGoal !== '—' ? (
                        <div className="flex items-center gap-1 text-sm">
                          <Target className="size-3 text-chart-1" />
                          <span className="truncate max-w-[100px]">
                            {submission.strategicGoal}
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {submission.overallrisk ? (
                        <div className="flex items-center gap-1 text-sm">
                          <AlertTriangle className="size-3 text-chart-5" />
                          {submission.overallrisk}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={cn(
                          'status-badge',
                          getStatusBadgeClass(submission.status || 'pending')
                        )}
                      >
                        {submission.status || 'Pending'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setSelectedSubmission(submission)}
                          >
                            <Eye className="size-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>{selectedSubmission?.submissiontitle}</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4 mt-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="p-4 rounded-lg bg-muted/50">
                                <p className="text-sm text-muted-foreground">Submitter</p>
                                <p className="font-medium">{selectedSubmission?.submitterName}</p>
                              </div>
                              <div className="p-4 rounded-lg bg-muted/50">
                                <p className="text-sm text-muted-foreground">Submission Date</p>
                                <p className="font-medium">
                                  {selectedSubmission?.submissiondate
                                    ? new Date(selectedSubmission.submissiondate).toLocaleDateString()
                                    : '—'}
                                </p>
                              </div>
                              <div className="p-4 rounded-lg bg-muted/50">
                                <p className="text-sm text-muted-foreground">Budget Needed</p>
                                <p className="font-medium">
                                  {selectedSubmission?.budgetneeded
                                    ? `$${selectedSubmission.budgetneeded.toLocaleString()}`
                                    : '—'}
                                </p>
                              </div>
                              <div className="p-4 rounded-lg bg-muted/50">
                                <p className="text-sm text-muted-foreground">Total Benefits</p>
                                <p className="font-medium text-chart-3">
                                  {selectedSubmission?.totalbenefits
                                    ? `$${selectedSubmission.totalbenefits.toLocaleString()}`
                                    : '—'}
                                </p>
                              </div>
                              <div className="p-4 rounded-lg bg-muted/50">
                                <p className="text-sm text-muted-foreground">Strategic Goal</p>
                                <p className="font-medium">
                                  {selectedSubmission?.strategicGoal || '—'}
                                </p>
                              </div>
                              <div className="p-4 rounded-lg bg-muted/50">
                                <p className="text-sm text-muted-foreground">Risk Level</p>
                                <p className="font-medium">
                                  {selectedSubmission?.overallrisk || '—'}
                                </p>
                              </div>
                            </div>
                            {selectedSubmission?.schedulesummary && (
                              <div className="p-4 rounded-lg bg-muted/50">
                                <p className="text-sm text-muted-foreground mb-1">Schedule Summary</p>
                                <p className="text-sm">{selectedSubmission.schedulesummary}</p>
                              </div>
                            )}
                            {selectedSubmission ? (
                              <div className="flex justify-end border-t pt-4">
                                <Button onClick={() => handleDownloadSynopsis(selectedSubmission)}>
                                  <Download className="mr-2 size-4" />
                                  Download Synopsis Report
                                </Button>
                              </div>
                            ) : null}
                          </div>
                        </DialogContent>
                      </Dialog>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
