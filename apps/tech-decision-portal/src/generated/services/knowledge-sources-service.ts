import type { KnowledgeSources } from '../models/knowledge-sources-model';
import type { IOperationOptions } from '../../lib/sharepoint-types';
import {
  createKnowledgeSource,
  getKnowledgeSources,
  updateKnowledgeSource,
} from '../../services/knowledgeAdministrationService';

export class KnowledgeSourcesService {
  static async create(record: Omit<KnowledgeSources, 'id'>): Promise<KnowledgeSources> {
    return createKnowledgeSource(record as unknown as Record<string, unknown>);
  }

  static async update(
    id: string,
    changedFields: Partial<Omit<KnowledgeSources, 'id'>>
  ): Promise<KnowledgeSources> {
    return updateKnowledgeSource(id, changedFields as Record<string, unknown>);
  }

  static async delete(id: string): Promise<void> {
    void id;
    throw new Error('Delete is not enabled for knowledgesources.');
  }

  static async get(id: string): Promise<KnowledgeSources> {
    const records = await getKnowledgeSources();
    const record = records.find((item) => String(item.id) === id);
    if (!record) throw new Error('Knowledge source was not found.');
    return record;
  }

  static async getAll(options?: IOperationOptions): Promise<KnowledgeSources[]> {
    return getKnowledgeSources(options);
  }
}