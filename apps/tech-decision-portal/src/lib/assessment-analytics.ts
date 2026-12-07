import type { DecisionFrameworkQuestions } from '@/generated/models';

export type AssessmentCount = { label: string; value: number };

export function getAssessmentAnswer(
  record: DecisionFrameworkQuestions,
  key: keyof DecisionFrameworkQuestions,
): string {
  const value: unknown = record[key];
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean).join('; ');
  return '';
}

export function splitAssessmentAnswers(value: string): string[] {
  return [...new Set(value.split(/;|\r?\n/).map((item) => item.trim()).filter(Boolean))];
}

export function countAssessmentAnswers(
  records: DecisionFrameworkQuestions[],
  selectAnswer: (record: DecisionFrameworkQuestions) => string,
  includeMissing = false,
): AssessmentCount[] {
  const counts = new Map<string, number>();

  for (const record of records) {
    const answers = splitAssessmentAnswers(selectAnswer(record));
    const values = answers.length > 0 ? answers : includeMissing ? ['Not provided'] : [];
    for (const answer of values) counts.set(answer, (counts.get(answer) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((first, second) => second.value - first.value || first.label.localeCompare(second.label));
}

export function getAssessmentTitle(record: DecisionFrameworkQuestions): string {
  return getAssessmentAnswer(record, 'title')
    || getAssessmentAnswer(record, 'field717DescribeTheProposedTechnologySolutionToTheStatedProblem')
    || `Assessment ${record.id}`;
}

export function getRecordedDecision(record: DecisionFrameworkQuestions): string {
  const match = getAssessmentTitle(record).match(/^\[(Approved|Rejected|In Review|Draft)\]\s*/i);
  return match?.[1] ?? 'Unreviewed';
}
