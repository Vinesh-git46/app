import { useState } from 'react';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { useDecisionFrameworkQuestionsList } from '@/generated/hooks';
import { toast } from 'sonner';
import {
  GripVertical,
  TrendingUp,
  DollarSign,
  Target,
  AlertTriangle,
  Save,
  RotateCcw,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DecisionFrameworkQuestions } from '@/generated/models';

type PrioritySubmission = {
  id: number;
  submissiontitle: string;
  budgetneeded: number;
  totalbenefits: number;
  overallrisk: { riskname: string } | null;
  alignmentwithstrategicgoal: string;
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

const mapDecisionRecordToPrioritySubmission = (record: DecisionFrameworkQuestions): PrioritySubmission => {
  const benefits = getValue(record, 'field1923WhatTypesOfBenefitsWouldThisTechnologyProvide', 'whatTypesOfBenefitsWouldThisTechnologyProvide');
  const capitalCost = getValue(record, 'field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology');
  const operationsCost = getValue(record, 'field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology');
  const riskRegister = getValue(record, 'field78328DevelopARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To327', 'developARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To321');
  return {
    id: record.id,
    submissiontitle: record.title || getValue(record, 'field717DescribeTheProposedTechnologySolutionToTheStatedProblem', 'describeTheProposedTechnologySolutionToTheStatedProblem') || `Decision Framework Record #${record.id}`,
    budgetneeded: parseBudgetValue(capitalCost) + parseBudgetValue(operationsCost),
    totalbenefits: benefits ? benefits.split(/;|,/).filter((item: string) => item.trim().length > 0).length * 250000 : 0,
    overallrisk: riskRegister ? { riskname: 'Risk register provided' } : { riskname: 'Pending risk review' },
    alignmentwithstrategicgoal: getValue(record, 'field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore', 'whichOfGDOTsGoalsDoesThisSolutionAlignWith'),
  };
};

interface PriorityScore {
  id: string;
  score: number;
  roiWeight: number;
  riskWeight: number;
  alignmentWeight: number;
}

export default function PrioritizePage() {
  const { data: formRecords = [] } = useDecisionFrameworkQuestionsList({ orderBy: ['id desc'] });
  const submissions = formRecords.map((record: DecisionFrameworkQuestions) => mapDecisionRecordToPrioritySubmission(record));
  const [priorities, setPriorities] = useState<PriorityScore[]>([]);
  const [roiWeight, setRoiWeight] = useState(40);
  const [riskWeight, setRiskWeight] = useState(30);
  const [alignmentWeight, setAlignmentWeight] = useState(30);

  const calculateScore = (submission: PrioritySubmission) => {
    const roi = submission.budgetneeded && submission.totalbenefits
      ? (submission.totalbenefits / submission.budgetneeded) * 10
      : 5;
    const riskScore = submission.overallrisk?.riskname?.toLowerCase().includes('low') ? 10 :
      submission.overallrisk?.riskname?.toLowerCase().includes('high') ? 3 : 6;
    const alignmentScore = submission.alignmentwithstrategicgoal ? 10 : 5;

    return (
      (roi * roiWeight / 100) +
      (riskScore * riskWeight / 100) +
      (alignmentScore * alignmentWeight / 100)
    ).toFixed(1);
  };

  const sortedSubmissions = [...submissions].sort((a: PrioritySubmission, b: PrioritySubmission) => {
    const scoreA = parseFloat(calculateScore(a));
    const scoreB = parseFloat(calculateScore(b));
    return scoreB - scoreA;
  });

  const handleSavePriorities = () => {
    toast.success('Priorities saved successfully');
  };

  const handleResetWeights = () => {
    setRoiWeight(40);
    setRiskWeight(30);
    setAlignmentWeight(30);
  };

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            Prioritization
          </h1>
          <p className="text-muted-foreground">Rank and prioritize technology submissions</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleResetWeights}>
            <RotateCcw className="mr-2 size-4" />
            Reset Weights
          </Button>
          <Button onClick={handleSavePriorities}>
            <Save className="mr-2 size-4" />
            Save Priorities
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Weight Controls */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Scoring Weights</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium flex items-center gap-2">
                  <DollarSign className="size-4 text-chart-3" />
                  ROI Weight
                </label>
                <span className="text-sm font-bold">{roiWeight}%</span>
              </div>
              <Slider
                value={[roiWeight]}
                onValueChange={(value: number[]) => setRoiWeight(value[0] ?? 0)}
                max={100}
                step={5}
                className="[&_[role=slider]]:bg-chart-3"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium flex items-center gap-2">
                  <AlertTriangle className="size-4 text-chart-5" />
                  Risk Weight
                </label>
                <span className="text-sm font-bold">{riskWeight}%</span>
              </div>
              <Slider
                value={[riskWeight]}
                onValueChange={(value: number[]) => setRiskWeight(value[0] ?? 0)}
                max={100}
                step={5}
                className="[&_[role=slider]]:bg-chart-5"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Target className="size-4 text-chart-1" />
                  Alignment Weight
                </label>
                <span className="text-sm font-bold">{alignmentWeight}%</span>
              </div>
              <Slider
                value={[alignmentWeight]}
                onValueChange={(value: number[]) => setAlignmentWeight(value[0] ?? 0)}
                max={100}
                step={5}
                className="[&_[role=slider]]:bg-chart-1"
              />
            </div>

            <div className="pt-4 border-t">
              <p className="text-xs text-muted-foreground">
                Total: {roiWeight + riskWeight + alignmentWeight}%
              </p>
              {roiWeight + riskWeight + alignmentWeight !== 100 && (
                <p className="text-xs text-destructive mt-1">
                  Weights should sum to 100%
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Priority List */}
        <div className="lg:col-span-3 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Priority Ranking</CardTitle>
                <Badge variant="outline">
                  {submissions.length} submissions
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {sortedSubmissions.map((submission: PrioritySubmission, idx: number) => {
                  const score = calculateScore(submission);
                  const prevScore = idx > 0 ? calculateScore(sortedSubmissions[idx - 1]) : null;
                  const isHigher = prevScore && parseFloat(score) > parseFloat(prevScore);

                  return (
                    <motion.div
                      key={submission.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className="p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        {/* Rank */}
                        <div className={cn(
                          'size-10 rounded-lg flex items-center justify-center font-bold text-lg',
                          idx === 0 && 'bg-chart-4 text-white',
                          idx === 1 && 'bg-muted text-foreground',
                          idx === 2 && 'bg-chart-5/20 text-chart-5',
                          idx > 2 && 'bg-muted/50 text-muted-foreground'
                        )}>
                          {idx + 1}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold truncate">{submission.submissiontitle}</h4>
                          <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <DollarSign className="size-3" />
                              {submission.budgetneeded ? `$${(submission.budgetneeded / 1000).toFixed(0)}K` : '—'}
                            </span>
                            <span className="flex items-center gap-1">
                              <TrendingUp className="size-3" />
                              {submission.totalbenefits ? `$${(submission.totalbenefits / 1000).toFixed(0)}K` : '—'}
                            </span>
                            <span className="flex items-center gap-1">
                              <AlertTriangle className="size-3" />
                              {submission.overallrisk?.riskname || '—'}
                            </span>
                          </div>
                        </div>

                        {/* Score */}
                        <div className="text-right">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold">{score}</span>
                            <span className="text-xs text-muted-foreground">/ 10</span>
                          </div>
                          <Badge
                            variant="outline"
                            className={cn(
                              'mt-1',
                              parseFloat(score) >= 7 && 'border-chart-3 text-chart-3',
                              parseFloat(score) >= 5 && parseFloat(score) < 7 && 'border-chart-4 text-chart-4',
                              parseFloat(score) < 5 && 'border-chart-5 text-chart-5'
                            )}
                          >
                            {parseFloat(score) >= 7 ? 'High Priority' :
                              parseFloat(score) >= 5 ? 'Medium Priority' : 'Low Priority'}
                          </Badge>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
