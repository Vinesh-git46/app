import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useDecisionFrameworkQuestionsList } from '@/generated/hooks';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  DollarSign,
  TrendingUp,
  Target,
  Layers,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import type { DecisionFrameworkQuestions } from '@/generated/models';

type PortfolioSubmission = {
  id: number;
  submissiontitle: string;
  submitterName: string;
  submissiondate: string;
  budgetneeded: number;
  totalbenefits: number;
  strategicGoal: string;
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

const mapDecisionRecordToPortfolioSubmission = (record: DecisionFrameworkQuestions): PortfolioSubmission => {
  const capitalCost = getValue(record, 'field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology');
  const operationsCost = getValue(record, 'field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology');
  const benefits = getValue(record, 'field1923WhatTypesOfBenefitsWouldThisTechnologyProvide', 'whatTypesOfBenefitsWouldThisTechnologyProvide');
  const strategicGoal = getValue(record, 'field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore', 'whichOfGDOTsGoalsDoesThisSolutionAlignWith');
  return {
    id: record.id,
    submissiontitle: record.title || getValue(record, 'field717DescribeTheProposedTechnologySolutionToTheStatedProblem', 'describeTheProposedTechnologySolutionToTheStatedProblem') || `Decision Framework Record #${record.id}`,
    submitterName: getValue(record, 'emailID') || 'GDOT user',
    submissiondate: record.modified || new Date().toISOString(),
    budgetneeded: parseBudgetValue(capitalCost) + parseBudgetValue(operationsCost),
    totalbenefits: benefits ? benefits.split(/;|,/).filter((item: string) => item.trim().length > 0).length * 250000 : 0,
    strategicGoal: strategicGoal || 'Unassigned',
    status: { statusname: 'Submitted' },
  };
};

const COLORS = ['#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function PortfolioPage() {
  const { data: formRecords = [] } = useDecisionFrameworkQuestionsList({ orderBy: ['id desc'] });
  const submissions = formRecords.map((record: DecisionFrameworkQuestions) => mapDecisionRecordToPortfolioSubmission(record));

  const totalBudget = submissions.reduce((acc: number, submission: PortfolioSubmission) => acc + (submission.budgetneeded || 0), 0);
  const totalBenefits = submissions.reduce((acc: number, submission: PortfolioSubmission) => acc + (submission.totalbenefits || 0), 0);
  const avgROI = totalBudget > 0 ? ((totalBenefits / totalBudget - 1) * 100) : 0;

  const statusCounts = {
    pending: 0,
    progress: submissions.filter((submission: PortfolioSubmission) => submission.status.statusname.toLowerCase().includes('submitted')).length,
    completed: 0,
    rejected: 0,
  };

  const statusData = [
    { name: 'Pending', value: statusCounts.pending, color: '#f59e0b' },
    { name: 'In Progress', value: statusCounts.progress, color: '#0ea5e9' },
    { name: 'Completed', value: statusCounts.completed, color: '#22c55e' },
    { name: 'Rejected', value: statusCounts.rejected, color: '#ef4444' },
  ].filter((item: { name: string; value: number; color: string }) => item.value > 0);

  const strategicGoals = Array.from(new Set(submissions.map((submission: PortfolioSubmission) => submission.strategicGoal || 'Unassigned')));
  const budgetByGoal = strategicGoals.map((goalName: string) => ({
    name: goalName.substring(0, 15) + (goalName.length > 15 ? '...' : ''),
    budget: submissions
      .filter((submission: PortfolioSubmission) => submission.strategicGoal === goalName)
      .reduce((acc: number, submission: PortfolioSubmission) => acc + (submission.budgetneeded || 0), 0) / 1000,
    benefits: submissions
      .filter((submission: PortfolioSubmission) => submission.strategicGoal === goalName)
      .reduce((acc: number, submission: PortfolioSubmission) => acc + (submission.totalbenefits || 0), 0) / 1000,
  }));

  const phaseDistribution = [
    { name: 'Plan', count: statusCounts.pending, budget: totalBudget * 0.3 / 1000000 },
    { name: 'Pilot', count: statusCounts.progress, budget: totalBudget * 0.4 / 1000000 },
    { name: 'Implement', count: statusCounts.completed, budget: totalBudget * 0.3 / 1000000 },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
          Portfolio Overview
        </h1>
        <p className="text-muted-foreground">Executive summary of technology initiatives</p>
      </div>

      {/* Key Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <Card className="metric-card border-l-4 border-l-chart-1">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Portfolio Budget</p>
                <p className="text-3xl font-bold mt-1">${(totalBudget / 1000000).toFixed(1)}M</p>
              </div>
              <div className="size-12 rounded-xl bg-chart-1/10 flex items-center justify-center">
                <DollarSign className="size-6 text-chart-1" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="metric-card border-l-4 border-l-chart-3">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Projected Benefits</p>
                <p className="text-3xl font-bold mt-1 text-chart-3">${(totalBenefits / 1000000).toFixed(1)}M</p>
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
                <p className="text-sm text-muted-foreground">Average ROI</p>
                <p className="text-3xl font-bold mt-1">{avgROI.toFixed(0)}%</p>
              </div>
              <div className="size-12 rounded-xl bg-chart-2/10 flex items-center justify-center">
                <Target className="size-6 text-chart-2" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="metric-card border-l-4 border-l-chart-4">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Initiatives</p>
                <p className="text-3xl font-bold mt-1">{submissions.length}</p>
              </div>
              <div className="size-12 rounded-xl bg-chart-4/10 flex items-center justify-center">
                <Layers className="size-6 text-chart-4" />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="size-5 text-primary" />
                Status Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={4}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 mt-4">
                {statusData.map((entry) => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <div className="size-3 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span className="text-sm text-muted-foreground">{entry.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Budget by Strategic Goal */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="size-5 text-primary" />
                Budget by Strategic Goal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={budgetByGoal} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tickFormatter={(v) => `$${v}K`} />
                    <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v: number) => [`$${v.toFixed(0)}K`, '']} />
                    <Legend />
                    <Bar dataKey="budget" name="Budget" fill="#0ea5e9" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="benefits" name="Benefits" fill="#22c55e" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Phase Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="size-5 text-primary" />
              Phase Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {phaseDistribution.map((phase, idx) => (
                <div
                  key={phase.name}
                  className={`p-5 rounded-xl phase-indicator phase-${phase.name.toLowerCase()}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-lg">{phase.name} Phase</h4>
                    <Badge variant="outline">{phase.count} initiatives</Badge>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Budget Allocation</span>
                      <span className="font-medium">${phase.budget.toFixed(1)}M</span>
                    </div>
                    <Progress value={submissions.length > 0 ? (phase.count / submissions.length) * 100 : 0} className="h-2" />
                    <p className="text-xs text-muted-foreground">
                      {submissions.length > 0 ? ((phase.count / submissions.length) * 100).toFixed(0) : '0'}% of portfolio
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="size-5 text-primary" />
              Recent Submissions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {submissions.slice(0, 5).map((submission: PortfolioSubmission) => (
                <div
                  key={submission.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-muted/50"
                >
                  <div className="flex items-center gap-4">
                    <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Layers className="size-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{submission.submissiontitle}</p>
                      <p className="text-sm text-muted-foreground">
                        {submission.submitterName} • {new Date(submission.submissiondate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-medium">
                        {submission.budgetneeded ? `$${(submission.budgetneeded / 1000).toFixed(0)}K` : '—'}
                      </p>
                      <p className="text-sm text-chart-3">
                        {submission.totalbenefits ? `+$${(submission.totalbenefits / 1000).toFixed(0)}K` : ''}
                      </p>
                    </div>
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
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
