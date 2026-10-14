import { getClient } from '../../../app-gen-sdk/data';
import type { DecisionFrameworkQuestions } from '../models/decision-framework-questions-model';
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const DATA_SOURCE_NAME = 'DecisionFrameworkQuestions';

export class DecisionFrameworkQuestionsService {
  static async create(record: Omit<DecisionFrameworkQuestions, 'id'>): Promise<DecisionFrameworkQuestions> {
    const result = await getClient().createRecordAsync(DATA_SOURCE_NAME, record);
    if (!result.success) throw result.error;
    return result.data as DecisionFrameworkQuestions;
  }

  static async update(
    id: string,
    changedFields: Partial<Omit<DecisionFrameworkQuestions, 'id'>>
  ): Promise<DecisionFrameworkQuestions> {
    const result = await getClient().updateRecordAsync(DATA_SOURCE_NAME, id, changedFields);
    if (!result.success) throw result.error;
    return result.data as DecisionFrameworkQuestions;
  }

  static async delete(id: string): Promise<void> {
    const result = await getClient().deleteRecordAsync(DATA_SOURCE_NAME, id);
    if (!result.success) throw result.error;
  }

  static async get(id: string): Promise<DecisionFrameworkQuestions> {
    const result = await getClient().retrieveRecordAsync(DATA_SOURCE_NAME, id);
    if (!result.success) throw result.error;
    return result.data as DecisionFrameworkQuestions;
  }

  static async getAll(options?: IOperationOptions): Promise<DecisionFrameworkQuestions[]> {
    const result = await getClient().retrieveMultipleRecordsAsync(DATA_SOURCE_NAME, options);
    if (!result.success) throw result.error;
    return result.data as DecisionFrameworkQuestions[];
  }
}