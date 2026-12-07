import type { AssesmentSynopsis } from '../models/assesment-synopsis-model';
import type { IOperationOptions } from '../../lib/sharepoint-types';
import {
  getAssessmentSynopsisDocuments,
  getAssessmentSynopsisItem,
} from '../../services/blueprintDocumentsService';

export class AssesmentSynopsisService {
  static async create(record: Omit<AssesmentSynopsis, 'id'>): Promise<AssesmentSynopsis> {
    void record;
    throw new Error('Create is not enabled for assesmentsynopsis.');
  }

  static async update(
    id: string,
    changedFields: Partial<Omit<AssesmentSynopsis, 'id'>>
  ): Promise<AssesmentSynopsis> {
    void id;
    void changedFields;
    throw new Error('Update is not enabled for assesmentsynopsis.');
  }

  static async delete(id: string): Promise<void> {
    void id;
    throw new Error('Delete is not enabled for assesmentsynopsis.');
  }

  static async get(id: string): Promise<AssesmentSynopsis> {
    return getAssessmentSynopsisItem(id);
  }

  static async getAll(options?: IOperationOptions): Promise<AssesmentSynopsis[]> {
    return getAssessmentSynopsisDocuments(options);
  }
}