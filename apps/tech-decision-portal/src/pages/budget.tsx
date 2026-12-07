import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useLiveDecisionFrameworkQuestions } from '@/hooks/use-live-decision-framework-questions';
import { countAssessmentAnswers, getAssessmentAnswer, getAssessmentTitle, getRecordedDecision, splitAssessmentAnswers } from '@/lib/assessment-analytics';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, DollarSign, LoaderCircle } from 'lucide-react';
import type { DecisionFrameworkQuestions } from '@/generated/models';

type BudgetSubmission = {
  id: number;
  title: string;
  upfrontCostRange: string;
  annualMaintenanceRange: string;
  benefits: string[];
  decision: string;
};

const mapDecisionRecordToBudgetSubmission = (record: DecisionFrameworkQuestions): BudgetSubmission => ({
  id: record.id,
  title: getAssessmentTitle(record),
  upfrontCostRange: getAssessmentAnswer(record, 'field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology'),
  annualMaintenanceRange: getAssessmentAnswer(record, 'field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology'),
  benefits: splitAssessmentAnswers(getAssessmentAnswer(record, 'field1923WhatTypesOfBenefitsWouldThisTechnologyProvide')),
  decision: getRecordedDecision(record),
});

const getCostRangeLabel = (value: string): string => {
  const range = value.match(/\$2 million or less|more than \$2 million|more than \$100,000|\$100,000 or less/i)?.[0];
  if (range) return range;
  if (value.toLowerCase().includes('not available')) return 'Not available';
  return value ? 'Other recorded response' : '';
};

const getBenefitLabels = (value: string): string => splitAssessmentAnswers(value)
  .map((answer) => {
    const heading = answer.split(/\.(?:\s|$)/, 1)[0].trim();
    return heading.length > 56 ? `${heading.slice(0, 53).trimEnd()}...` : heading;
  })
  .join('; ');

export default function BudgetPage() {
  const { data: formRecords = [], isLoading, isFetching, isError, error } = useLiveDecisionFrameworkQuestions();
  const submissions = formRecords.map(mapDecisionRecordToBudgetSubmission);
  const totalAssessments = submissions.length;
  const upfrontCostCount = submissions.filter((submission) => submission.upfrontCostRange).length;
  const maintenanceCount = submissions.filter((submission) => submission.annualMaintenanceRange).length;
  const benefitsCount = submissions.filter((submission) => submission.benefits.length > 0).length;
  const upfrontCostDistribution = countAssessmentAnswers(
    formRecords,
    (record) => getCostRangeLabel(getAssessmentAnswer(record, 'field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology')),
    true,
  );
  const maintenanceDistribution = countAssessmentAnswers(
    formRecords,
    (record) => getCostRangeLabel(getAssessmentAnswer(record, 'field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology')),
    true,
  );
  const benefitsDistribution = countAssessmentAnswers(
    formRecords,
    (record) => getBenefitLabels(getAssessmentAnswer(record, 'field1923WhatTypesOfBenefitsWouldThisTechnologyProvide')),
    true,
  );

  return (
    <div className="min-w-0 space-y-6 p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>Budget Analysis</h1>
        <p className="text-muted-foreground">Cost estimates and qualitative benefits reported in SharePoint</p>
      </div>

      {isLoading || isFetching ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <LoaderCircle className="size-4 animate-spin" />
          {isLoading ? 'Loading live SharePoint assessments...' : 'Refreshing SharePoint data...'}
        </p>
      ) : null}
      {isError ? (
        <p role="alert" className="text-sm text-destructive">
          {error instanceof Error ? error.message : 'Unable to load SharePoint assessments.'}
        </p>
      ) : null}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <MetricCard title="Upfront Cost Responses" value={isLoading ? '—' : `${upfrontCostCount} / ${totalAssessments}`} detail="Range selected in SharePoint" icon={<DollarSign className="size-6 text-chart-1" />} />
        <MetricCard title="Annual O&M Responses" value={isLoading ? '—' : `${maintenanceCount} / ${totalAssessments}`} detail="Range selected in SharePoint" icon={<DollarSign className="size-6 text-chart-3" />} />
        <MetricCard title="Benefits Recorded" value={isLoading ? '—' : `${benefitsCount} / ${totalAssessments}`} detail="Qualitative benefit responses" icon={<AlertTriangle className="size-6 text-chart-2" />} />
        <MetricCard title="Assessments" value={isLoading ? '—' : String(totalAssessments)} detail="Live SharePoint records" icon={<DollarSign className="size-6 text-chart-4" />} />
      </motion.div>

      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-3">
        <DistributionChart title="Upfront Cost Ranges" data={upfrontCostDistribution} color="#0ea5e9" />
        <DistributionChart title="Annual O&M Ranges" data={maintenanceDistribution} color="#22c55e" />
        <DistributionChart title="Reported Benefits" data={benefitsDistribution} color="#f59e0b" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="size-5 text-primary" />
            Cost and Benefit Responses by Assessment
          </CardTitle>
          <p className="text-sm text-muted-foreground">Ranges are shown as recorded and are not converted into estimated totals or ROI.</p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="w-full overflow-x-auto">
            <Table className="min-w-[980px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Assessment</TableHead>
                  <TableHead>Upfront cost range</TableHead>
                  <TableHead>Annual O&amp;M range</TableHead>
                  <TableHead>Benefits</TableHead>
                  <TableHead>Decision</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.map((submission) => (
                  <TableRow key={submission.id}>
                    <TableCell className="max-w-[240px] truncate font-medium">{submission.title}</TableCell>
                    <TableCell className="max-w-[320px] whitespace-normal break-words">{submission.upfrontCostRange || 'Not provided'}</TableCell>
                    <TableCell className="max-w-[320px] whitespace-normal break-words">{submission.annualMaintenanceRange || 'Not provided'}</TableCell>
                    <TableCell className="max-w-[280px] whitespace-normal break-words">{submission.benefits.join(', ') || 'Not provided'}</TableCell>
                    <TableCell><Badge variant="outline">{submission.decision}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({ title, value, detail, icon }: { title: string; value: string; detail: string; icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="mt-1 text-3xl font-bold">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
          </div>
          <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function DistributionChart({ title, data, color }: { title: string; data: Array<{ label: string; value: number }>; color: string }) {
  return (
    <Card className="min-w-0">
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="min-w-0">
        <div className="h-[300px] min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: 16, right: 12 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="label" width={150} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" name="Assessments" fill={color} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
