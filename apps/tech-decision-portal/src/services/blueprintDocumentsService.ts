import type { IOperationOptions } from '@/lib/sharepoint-types';
import type { AssesmentSynopsis } from '@/generated/models/assesment-synopsis-model';
import { SharePointDataService } from './sharepointDataService';

const service = new SharePointDataService<AssesmentSynopsis>('AssesmentSynopsis');

export const getAssessmentSynopsisDocuments = (options?: IOperationOptions) => service.getAll(options);
export const getAssessmentSynopsisItem = (itemId: string) => service.getById(itemId);
export const getAssessmentSynopsisMetadata = () => service.getMetadata();