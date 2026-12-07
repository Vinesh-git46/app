import type { QuestionKnowledgeMapping } from '../models/question-knowledge-mapping-model';
import type { IOperationOptions } from '../../lib/sharepoint-types';
import {
  createQuestionKnowledgeMapping,
  getQuestionKnowledgeMappings,
  updateQuestionKnowledgeMapping,
} from '../../services/knowledgeAdministrationService';

export class QuestionKnowledgeMappingService {
  static async create(record: Omit<QuestionKnowledgeMapping, 'id'>): Promise<QuestionKnowledgeMapping> {
    return createQuestionKnowledgeMapping(record as unknown as Record<string, unknown>);
  }

  static async update(
    id: string,
    changedFields: Partial<Omit<QuestionKnowledgeMapping, 'id'>>
  ): Promise<QuestionKnowledgeMapping> {
    return updateQuestionKnowledgeMapping(id, changedFields as Record<string, unknown>);
  }

  static async delete(id: string): Promise<void> {
    void id;
    throw new Error('Delete is not enabled for questionknowledgemapping.');
  }

  static async get(id: string): Promise<QuestionKnowledgeMapping> {
    const records = await getQuestionKnowledgeMappings();
    const record = records.find((item) => String(item.id) === id);
    if (!record) throw new Error('Question knowledge mapping was not found.');
    return record;
  }

  static async getAll(options?: IOperationOptions): Promise<QuestionKnowledgeMapping[]> {
    return getQuestionKnowledgeMappings(options);
  }
}