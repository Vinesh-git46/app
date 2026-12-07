import type { DecisionFrameworkQuestions } from '../models/decision-framework-questions-model';
import type { IOperationOptions } from '../../lib/sharepoint-types';
import {
  createSubmission,
  getExistingAssessments,
  getSubmission,
  updateSubmission,
} from '../../services/submissionService';

export class DecisionFrameworkQuestionsService {
  static async create(record: Omit<DecisionFrameworkQuestions, 'id'>): Promise<DecisionFrameworkQuestions> {
    return createSubmission(record as unknown as Record<string, unknown>);
  }

  static async update(
    id: string,
    changedFields: Partial<Omit<DecisionFrameworkQuestions, 'id'>>
  ): Promise<DecisionFrameworkQuestions> {
    return updateSubmission(id, changedFields as Record<string, unknown>);
  }

  static async delete(id: string): Promise<void> {
    void id;
    throw new Error('Delete is not enabled for decisionframeworkquestions.');
  }

  static async get(id: string): Promise<DecisionFrameworkQuestions> {
    return getSubmission(id);
  }

  static async getAll(options?: IOperationOptions): Promise<DecisionFrameworkQuestions[]> {
    return getExistingAssessments(options);
  }
}