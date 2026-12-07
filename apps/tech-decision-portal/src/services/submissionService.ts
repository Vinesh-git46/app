import type { IOperationOptions } from '@/lib/sharepoint-types';
import type { DecisionFrameworkQuestions } from '@/generated/models/decision-framework-questions-model';
import { SharePointDataService } from './sharepointDataService';

const service = new SharePointDataService<DecisionFrameworkQuestions>('DecisionFrameworkQuestions');

export const getExistingAssessments = (options?: IOperationOptions) => service.getAll(options);
export const getMySubmissions = (options?: IOperationOptions) => service.getAll(options);
export const getAllSubmissions = (options?: IOperationOptions) => service.getAll(options);
export const getReviewSubmissions = (options?: IOperationOptions) => service.getAll(options);
export const getPrioritizationSubmissions = (options?: IOperationOptions) => service.getAll(options);
export const getPortfolioSubmissions = (options?: IOperationOptions) => service.getAll(options);
export const getBudgetSubmissions = (options?: IOperationOptions) => service.getAll(options);
export const getSubmission = (itemId: string) => service.getById(itemId);
export const createSubmission = (fields: Record<string, unknown>) => service.create(fields);
export const updateSubmission = (itemId: string, fields: Record<string, unknown>) => service.update(itemId, fields);
export const updateReviewFields = updateSubmission;
export const getSubmissionSourceMetadata = () => service.getMetadata();