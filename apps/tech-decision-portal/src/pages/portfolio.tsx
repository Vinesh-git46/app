import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useLiveDecisionFrameworkQuestions } from '@/hooks/use-live-decision-framework-questions';
import { countAssessmentAnswers, getAssessmentAnswer, getAssessmentTitle, getRecordedDecision, splitAssessmentAnswers } from '@/lib/assessment-analytics';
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
  LoaderCircle,
} from 'lucide-react';
import type { DecisionFrameworkQuestions } from '@/generated/models';

type PortfolioSubmission = {
  id: number;
  title: string;
  strategicGoals: string;
  deployment: string;
  upfrontCostRange: string;
  annualMaintenanceRange: string;
  benefits: string[];
  decision: string;
};

const mapDecisionRecordToPortfolioSubmission = (record: DecisionFrameworkQuestions): PortfolioSubmission => {
  return {
    id: record.id,
    title: getAssessmentTitle(record),
    strategicGoals: getAssessmentAnswer(record, 'field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore'),
    deployment: getAssessmentAnswer(record, 'field1421IsThisTechnologySolutionEnvisionedAsAPilotOrAFullDeployment'),
    upfrontCostRange: getAssessmentAnswer(record, 'field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology'),
    annualMaintenanceRange: getAssessmentAnswer(record, 'field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology'),
    benefits: splitAssessmentAnswers(getAssessmentAnswer(record, 'field1923WhatTypesOfBenefitsWouldThisTechnologyProvide')),
    decision: getRecordedDecision(record),
  };
};

const STATUS_COLORS: Record<string, string> = {
  Unreviewed: '#0ea5e9',
  'In Review': '#f59e0b',
  Approved: '#22c55e',
  Rejected: '#ef4444',
  Draft: '#8b5cf6',
};

const getChartAnswerLabels = (value: string): string => splitAssessmentAnswers(value)
  .map((answer) => {
    const deployment = answer.match(/^(Pilot|Full Deployment)\b/i)?.[1];
    if (deployment) return deployment;
    const option = answer.split(/\s[-–—]\s/, 1)[0].trim();
    return option.length > 38 ? `${option.slice(0, 35).trimEnd()}...` : option;
  })
  .join('; ');

export default function PortfolioPage() {
  const { data: formRecords = [], isLoading, isFetching, isError, error } = useLiveDecisionFrameworkQuestions();
  const submissions = formRecords.map((record: DecisionFrameworkQuestions) => mapDecisionRecordToPortfolioSubmission(record));
  const totalInitiatives = submissions.length;
  const upfrontCostCount = submissions.filter((submission) => submission.upfrontCostRange).length;
  const maintenanceCount = submissions.filter((submission) => submission.annualMaintenanceRange).length;
  const benefitsCount = submissions.filter((submission) => submission.benefits.length > 0).length;
  const statusData = countAssessmentAnswers(formRecords, getRecordedDecision)
    .map((item) => ({ name: item.label, value: item.value, color: STATUS_COLORS[item.label] ?? '#64748b' }));
  const initiativesByGoal = countAssessmentAnswers(
    formRecords,
    (record) => getChartAnswerLabels(getAssessmentAnswer(record, 'field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore')),
    true,
  );
  const deploymentDistribution = countAssessmentAnswers(
    formRecords,
    (record) => getChartAnswerLabels(getAssessmentAnswer(record, 'field1421IsThisTechnologySolutionEnvisionedAsAPilotOrAFullDeployment')),
    true,
  );

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
          Portfolio Overview
        </h1>
        <p className="text-muted-foreground">Executive summary of technology initiatives</p>
      </div>
      {isLoading || isFetching ? <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status"><LoaderCircle className="size-4 animate-spin" />{isLoading ? 'Loading live SharePoint assessments...' : 'Refreshing SharePoint data...'}</p> : null}
      {isError ? <p role="alert" className="text-sm text-destructive">{error instanceof Error ? error.message : 'Unable to load SharePoint assessments.'}</p> : null}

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
                <p className="text-sm text-muted-foreground">Upfront Cost Responses</p>
                <p className="text-3xl font-bold mt-1">{isLoading ? '—' : `${upfrontCostCount} / ${totalInitiatives}`}</p>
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
                <p className="text-sm text-muted-foreground">Annual O&amp;M Responses</p>
                <p className="text-3xl font-bold mt-1 text-chart-3">{isLoading ? '—' : `${maintenanceCount} / ${totalInitiatives}`}</p>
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
                <p className="text-sm text-muted-foreground">Benefits Recorded</p>
                <p className="text-3xl font-bold mt-1">{isLoading ? '—' : `${benefitsCount} / ${totalInitiatives}`}</p>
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
                <p className="text-3xl font-bold mt-1">{isLoading ? '—' : totalInitiatives}</p>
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
                Initiatives by Strategic Goal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={initiativesByGoal} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="label" width={150} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Initiatives" fill="#0ea5e9" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Deployment Distribution */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
                Deployment Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {deploymentDistribution.map((deployment) => (
                <div
                  key={deployment.label}
                  className="rounded-xl border bg-card p-5 text-card-foreground"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-lg">{deployment.label}</h4>
                    <Badge variant="outline">{deployment.value} initiatives</Badge>
                  </div>
                  <div className="space-y-3">
                    <Progress value={totalInitiatives > 0 ? (deployment.value / totalInitiatives) * 100 : 0} className="h-2" />
                    <p className="text-xs text-muted-foreground">
                      {totalInitiatives > 0 ? ((deployment.value / totalInitiatives) * 100).toFixed(0) : '0'}% of portfolio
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
                      <p className="font-medium">{submission.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {submission.strategicGoals || 'No strategic goal provided'} • {submission.deployment || 'No deployment type provided'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-medium">Upfront: {submission.upfrontCostRange || 'Not provided'}</p>
                      <p className="text-sm text-muted-foreground">O&amp;M: {submission.annualMaintenanceRange || 'Not provided'}</p>
                      <p className="text-sm text-chart-3">Benefits: {submission.benefits.join(', ') || 'Not provided'}</p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`
                      `}
                    >
                      {submission.decision}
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
