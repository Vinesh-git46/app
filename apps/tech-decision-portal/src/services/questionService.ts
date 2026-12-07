import type { IOperationOptions } from '@/lib/sharepoint-types';
import type { BlueprintQuestions } from '@/generated/models/blueprint-questions-model';
import { SharePointDataService } from './sharepointDataService';

const service = new SharePointDataService<BlueprintQuestions>('BlueprintQuestions');

export const getBlueprintQuestions = (options?: IOperationOptions) => service.getAll(options);
export const getBlueprintQuestion = (itemId: string) => service.getById(itemId);
export const getQuestionSourceMetadata = () => service.getMetadata();