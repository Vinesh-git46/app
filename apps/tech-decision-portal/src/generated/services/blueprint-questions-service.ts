import type { BlueprintQuestions } from '../models/blueprint-questions-model';
import type { IOperationOptions } from '../../lib/sharepoint-types';
import { getBlueprintQuestion, getBlueprintQuestions } from '../../services/questionService';

export class BlueprintQuestionsService {
  static async create(record: Omit<BlueprintQuestions, 'id'>): Promise<BlueprintQuestions> {
    void record;
    throw new Error('Create is not enabled for blueprintquestions.');
  }

  static async update(
    id: string,
    changedFields: Partial<Omit<BlueprintQuestions, 'id'>>
  ): Promise<BlueprintQuestions> {
    void id;
    void changedFields;
    throw new Error('Update is not enabled for blueprintquestions.');
  }

  static async delete(id: string): Promise<void> {
    void id;
    throw new Error('Delete is not enabled for blueprintquestions.');
  }

  static async get(id: string): Promise<BlueprintQuestions> {
    return getBlueprintQuestion(id);
  }

  static async getAll(options?: IOperationOptions): Promise<BlueprintQuestions[]> {
    return getBlueprintQuestions(options);
  }
}