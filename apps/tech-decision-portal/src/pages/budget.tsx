import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useDecisionFrameworkQuestionsList } from '@/generated/hooks';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Wallet,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import type { DecisionFrameworkQuestions } from '@/generated/models';

type BudgetSubmission = {
  id: number;
  submissiontitle: string;
  budgetneeded: number;
  totalbenefits: number;
  totallifecyclecost: number;
  status: { statusname: string };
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
  const normalized = value.toLowerCase();
  if (normalized.includes('more than $2 million')) return 2500000;
  if (normalized.includes('$2 million or less')) return 2000000;
  if (normalized.includes('more than $100,000')) return 150000;
  if (normalized.includes('$100,000 or less')) return 100000;
  const parsed = Number(value.replace(/[^0-9.]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
};

const mapDecisionRecordToBudgetSubmission = (record: DecisionFrameworkQuestions): BudgetSubmission => {
  const capitalCost = getValue(record, 'field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology');
  const operationsCost = getValue(record, 'field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology');
  const benefits = getValue(record, 'field1923WhatTypesOfBenefitsWouldThisTechnologyProvide', 'whatTypesOfBenefitsWouldThisTechnologyProvide');
  const budgetneeded = parseBudgetValue(capitalCost) + parseBudgetValue(operationsCost);
  return {
    id: record.id,
    submissiontitle: record.title || getValue(record, 'field717DescribeTheProposedTechnologySolutionToTheStatedProblem', 'describeTheProposedTechnologySolutionToTheStatedProblem') || `Decision Framework Record #${record.id}`,
    budgetneeded,
    totalbenefits: benefits ? benefits.split(/;|,/).filter((item: string) => item.trim().length > 0).length * 250000 : 0,
    totallifecyclecost: budgetneeded + parseBudgetValue(operationsCost) * 5,
    status: { statusname: 'Submitted' },
  };
};

export default function BudgetPage() {
  const { data: formRecords = [] } = useDecisionFrameworkQuestionsList({ orderBy: ['id desc'] });
  const submissions = formRecords.map((record: DecisionFrameworkQuestions) => mapDecisionRecordToBudgetSubmission(record));

  const totalBudget = submissions.reduce((acc: number, submission: BudgetSubmission) => acc + (submission.budgetneeded || 0), 0);
  const totalBenefits = submissions.reduce((acc: number, submission: BudgetSubmission) => acc + (submission.totalbenefits || 0), 0);
  const totalLifecycle = submissions.reduce((acc: number, submission: BudgetSubmission) => acc + (submission.totallifecyclecost || 0), 0);
  const netBenefit = totalBenefits - totalBudget;

  // Mock quarterly data
  const quarterlyData = [
    { quarter: 'Q1 2024', budget: 250000, benefits: 150000, net: -100000 },
    { quarter: 'Q2 2024', budget: 350000, benefits: 400000, net: 50000 },
    { quarter: 'Q3 2024', budget: 400000, benefits: 600000, net: 200000 },
    { quarter: 'Q4 2024', budget: 300000, benefits: 750000, net: 450000 },
    { quarter: 'Q1 2025', budget: totalBudget / 4, benefits: totalBenefits / 4, net: (totalBenefits - totalBudget) / 4 },
  ];

  // Budget allocation by phase
  const phaseAllocation = [
    { phase: 'Plan', allocated: totalBudget * 0.2, spent: totalBudget * 0.15 },
    { phase: 'Pilot', allocated: totalBudget * 0.3, spent: totalBudget * 0.2 },
    { phase: 'Implement', allocated: totalBudget * 0.5, spent: totalBudget * 0.25 },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
          Budget Analysis
        </h1>
        <p className="text-muted-foreground">Financial overview of technology portfolio</p>
      </div>

      {/* Key Financial Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <Card className="metric-card border-l-4 border-l-chart-1">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Budget</p>
                <p className="text-3xl font-bold mt-1">${(totalBudget / 1000000).toFixed(2)}M</p>
                <p className="text-xs text-muted-foreground mt-1">Across all submissions</p>
              </div>
              <div className="size-12 rounded-xl bg-chart-1/10 flex items-center justify-center">
                <Wallet className="size-6 text-chart-1" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="metric-card border-l-4 border-l-chart-3">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Benefits</p>
                <p className="text-3xl font-bold mt-1 text-chart-3">${(totalBenefits / 1000000).toFixed(2)}M</p>
                <p className="text-xs text-muted-foreground mt-1">Projected value</p>
              </div>
              <div className="size-12 rounded-xl bg-chart-3/10 flex items-center justify-center">
                <TrendingUp className="size-6 text-chart-3" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="metric-card border-l-4 border-l-chart-2">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Net Benefit</p>
                <p className={`text-3xl font-bold mt-1 ${netBenefit >= 0 ? 'text-chart-3' : 'text-chart-5'}`}>
                  {netBenefit >= 0 ? '+' : ''}${(netBenefit / 1000000).toFixed(2)}M
                </p>
                <p className="text-xs text-muted-foreground mt-1">Benefits - Costs</p>
              </div>
              <div className="size-12 rounded-xl bg-chart-2/10 flex items-center justify-center">
                {netBenefit >= 0 ? (
                  <TrendingUp className="size-6 text-chart-2" />
                ) : (
                  <TrendingDown className="size-6 text-chart-5" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="metric-card border-l-4 border-l-chart-4">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Lifecycle Cost</p>
                <p className="text-3xl font-bold mt-1">${(totalLifecycle / 1000000).toFixed(2)}M</p>
                <p className="text-xs text-muted-foreground mt-1">Total ownership</p>
              </div>
              <div className="size-12 rounded-xl bg-chart-4/10 flex items-center justify-center">
                <PiggyBank className="size-6 text-chart-4" />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quarterly Trend */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="size-5 text-primary" />
                Quarterly Budget vs Benefits
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={quarterlyData}>
                    <defs>
                      <linearGradient id="budgetGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="benefitsGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="quarter" tick={{ fontSize: 12 }} />
                    <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} />
                    <Tooltip formatter={(v: number) => [`$${(v / 1000).toFixed(0)}K`, '']} />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="budget"
                      name="Budget"
                      stroke="#0ea5e9"
                      fill="url(#budgetGradient)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="benefits"
                      name="Benefits"
                      stroke="#22c55e"
                      fill="url(#benefitsGradient)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Phase Allocation */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="size-5 text-primary" />
                Budget by Phase
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={phaseAllocation}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="phase" />
                    <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} />
                    <Tooltip formatter={(v: number) => [`$${(v / 1000).toFixed(0)}K`, '']} />
                    <Legend />
                    <Bar dataKey="allocated" name="Allocated" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="spent" name="Spent" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Submission Budget Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-primary" />
              Budget by Submission
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Submission</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Budget</TableHead>
                  <TableHead className="text-right">Benefits</TableHead>
                  <TableHead className="text-right">ROI</TableHead>
                  <TableHead>Utilization</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.map((submission: BudgetSubmission) => {
                  const roi = submission.budgetneeded && submission.totalbenefits
                    ? ((submission.totalbenefits / submission.budgetneeded - 1) * 100)
                    : 0;
                  const utilization = submission.budgetneeded && totalBudget ? Math.max(20, Math.min(95, (submission.budgetneeded / totalBudget) * 100)) : 20;

                  return (
                    <TableRow key={submission.id}>
                      <TableCell className="font-medium max-w-[200px] truncate">
                        {submission.submissiontitle}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`
                            ${submission.status?.statusname?.toLowerCase().includes('approved') ? 'status-badge-approved' : ''}
                            ${submission.status?.statusname?.toLowerCase().includes('progress') ? 'status-badge-progress' : ''}
                            ${submission.status?.statusname?.toLowerCase().includes('pending') ? 'status-badge-pending' : ''}
                          `}
                        >
                          {submission.status?.statusname || 'Pending'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {submission.budgetneeded
                          ? `$${(submission.budgetneeded / 1000).toFixed(0)}K`
                          : '—'}
                      </TableCell>
                      <TableCell className="text-right text-chart-3">
                        {submission.totalbenefits
                          ? `$${(submission.totalbenefits / 1000).toFixed(0)}K`
                          : '—'}
                      </TableCell>
                      <TableCell className={`text-right ${roi >= 0 ? 'text-chart-3' : 'text-chart-5'}`}>
                        {submission.budgetneeded && submission.totalbenefits
                          ? `${roi >= 0 ? '+' : ''}${roi.toFixed(0)}%`
                          : '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={utilization} className="h-2 w-20" />
                          <span className="text-sm text-muted-foreground">{utilization.toFixed(0)}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
