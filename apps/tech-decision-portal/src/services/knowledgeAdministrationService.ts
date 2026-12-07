import type { IOperationOptions } from '@/lib/sharepoint-types';
import type { KnowledgeSources } from '@/generated/models/knowledge-sources-model';
import type { BlueprintQuestions } from '@/generated/models/blueprint-questions-model';
import type { QuestionKnowledgeMapping } from '@/generated/models/question-knowledge-mapping-model';
import { SharePointDataService } from './sharepointDataService';

const sourceService = new SharePointDataService<KnowledgeSources>('KnowledgeSources');
const questionService = new SharePointDataService<BlueprintQuestions>('BlueprintQuestions');
const mappingService = new SharePointDataService<QuestionKnowledgeMapping>('QuestionKnowledgeMapping');

export const getKnowledgeSources = (options?: IOperationOptions) => sourceService.getAll(options);
export const createKnowledgeSource = (fields: Record<string, unknown>) => sourceService.create(fields);
export const updateKnowledgeSource = (itemId: string, fields: Record<string, unknown>) => sourceService.update(itemId, fields);
export const getQuestionsForMapping = (options?: IOperationOptions) => questionService.getAll(options);
export const getQuestionKnowledgeMappings = (options?: IOperationOptions) => mappingService.getAll(options);
export const createQuestionKnowledgeMapping = (fields: Record<string, unknown>) => mappingService.create(fields);
export const updateQuestionKnowledgeMapping = (itemId: string, fields: Record<string, unknown>) => mappingService.update(itemId, fields);