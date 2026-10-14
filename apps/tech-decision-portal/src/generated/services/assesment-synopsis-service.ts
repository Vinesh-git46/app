import { getClient } from '../../../app-gen-sdk/data';
import type { AssesmentSynopsis } from '../models/assesment-synopsis-model';
import type { IOperationOptions } from '../../../app-gen-sdk/data/common/types';

const DATA_SOURCE_NAME = 'AssesmentSynopsis';

export class AssesmentSynopsisService {
  static async create(record: Omit<AssesmentSynopsis, 'id'>): Promise<AssesmentSynopsis> {
    const result = await getClient().createRecordAsync(DATA_SOURCE_NAME, record);
    if (!result.success) throw result.error;
    return result.data as AssesmentSynopsis;
  }

  static async update(
    id: string,
    changedFields: Partial<Omit<AssesmentSynopsis, 'id'>>
  ): Promise<AssesmentSynopsis> {
    const result = await getClient().updateRecordAsync(DATA_SOURCE_NAME, id, changedFields);
    if (!result.success) throw result.error;
    return result.data as AssesmentSynopsis;
  }

  static async delete(id: string): Promise<void> {
    const result = await getClient().deleteRecordAsync(DATA_SOURCE_NAME, id);
    if (!result.success) throw result.error;
  }

  static async get(id: string): Promise<AssesmentSynopsis> {
    const result = await getClient().retrieveRecordAsync(DATA_SOURCE_NAME, id);
    if (!result.success) throw result.error;
    return result.data as AssesmentSynopsis;
  }

  static async getAll(options?: IOperationOptions): Promise<AssesmentSynopsis[]> {
    const result = await getClient().retrieveMultipleRecordsAsync(DATA_SOURCE_NAME, options);
    if (!result.success) throw result.error;
    return result.data as AssesmentSynopsis[];
  }
}