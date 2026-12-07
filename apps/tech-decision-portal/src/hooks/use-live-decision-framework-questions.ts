import { useQuery } from '@tanstack/react-query';
import type { IOperationOptions } from '@/lib/sharepoint-types';
import { DecisionFrameworkQuestionsService } from '@/generated/services/decision-framework-questions-service';

const options: IOperationOptions = { orderBy: ['id desc'] };

export function useLiveDecisionFrameworkQuestions() {
  return useQuery({
    queryKey: ['decisionFrameworkQuestions-list', options],
    queryFn: () => DecisionFrameworkQuestionsService.getAll(options),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}
