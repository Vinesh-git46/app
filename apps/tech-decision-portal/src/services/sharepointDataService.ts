import type { IOperationOptions } from '@/lib/sharepoint-types';
import { SHAREPOINT_LISTS, type SharePointFieldMapping, type SharePointListKey } from '@/lib/sharepoint-config';
import {
  createSharePointItem,
  getSharePointItemWithColumns,
  getSharePointItemsWithColumns,
  getSharePointSourceMetadata,
  updateSharePointItem,
  type SharePointApiItem,
  type SharePointSourceKey,
} from '@/api/sharepointApi';

type SharePointRecord = { id: number };

export const SOURCE_BY_LIST_KEY: Record<SharePointListKey, SharePointSourceKey> = {
  DecisionFrameworkQuestions: 'decisionframeworkquestions',
  BlueprintQuestions: 'blueprintquestions',
  KnowledgeSources: 'knowledgesources',
  QuestionKnowledgeMapping: 'questionknowledgemapping',
  AssesmentSynopsis: 'assesmentsynopsis',
  PJSQuestions: 'pjsquestions',
};

const normalize = (value: string): string => value.toLocaleLowerCase();

const getFieldValue = (fields: Record<string, unknown>, key: string): unknown => {
  const foundKey = Object.keys(fields).find((field) => normalize(field) === normalize(key));
  return foundKey ? fields[foundKey] : undefined;
};

const mapItem = <T>(item: SharePointApiItem, mappings: Record<string, SharePointFieldMapping>): T => {
  const record: Record<string, unknown> = { id: Number(item.id) };
  for (const [property, mapping] of Object.entries(mappings)) {
    const fieldName = mapping.internalName ?? mapping.displayName ?? property;
    if (mapping.kind === 'lookup') {
      const lookupId = getFieldValue(item.fields, `${fieldName}LookupId`);
      const lookupValue = getFieldValue(item.fields, fieldName);
      record[property] = lookupId === undefined
        ? lookupValue
        : { id: lookupId, title: typeof lookupValue === 'string' ? lookupValue : '' };
    } else {
      record[property] = getFieldValue(item.fields, fieldName);
    }
  }
  return record as T;
};

const resolveMappings = (
  mappings: Record<string, SharePointFieldMapping>,
  columns: Array<{ name: string; displayName: string }>,
  listKey: SharePointListKey,
): Record<string, SharePointFieldMapping> => Object.fromEntries(
  Object.entries(mappings).map(([property, mapping]) => {
    const column = columns.find((item) =>
      (mapping.internalName && normalize(item.name) === normalize(mapping.internalName))
      || (mapping.displayName && normalize(item.displayName) === normalize(mapping.displayName)),
    );
    if (!column) {
      const expected = mapping.internalName ?? mapping.displayName ?? property;
      throw new Error(`SharePoint column for '${property}' was not found in '${listKey}'; expected '${expected}'.`);
    }
    return [property, { ...mapping, internalName: column.name }];
  }),
);

const compareValues = (left: unknown, right: unknown): number => {
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true, sensitivity: 'base' });
};

const applyOptions = <T extends { id: number }>(records: T[], options?: IOperationOptions): T[] => {
  let result = records;
  if (options?.filter) {
    const match = options.filter.match(/^([\w.]+)\s+(eq|ne|contains|startswith)\s+(?:'((?:[^']|'')*)'|(-?\d+(?:\.\d+)?)|(true|false))$/i);
    if (!match) throw new Error('Unsupported local SharePoint filter.');
    const [, property, operator, rawText, rawNumber, rawBoolean] = match;
    const expected: unknown = rawNumber !== undefined
      ? Number(rawNumber)
      : rawBoolean !== undefined
        ? rawBoolean === 'true'
        : rawText?.replace(/''/g, "'");
    result = result.filter((record) => {
      const comparison = compareValues((record as Record<string, unknown>)[property], expected);
      if (operator.toLowerCase() === 'eq') return comparison === 0;
      if (operator.toLowerCase() === 'ne') return comparison !== 0;
      if (operator.toLowerCase() === 'contains') {
        return String((record as Record<string, unknown>)[property] ?? '').toLowerCase().includes(String(expected).toLowerCase());
      }
      return String((record as Record<string, unknown>)[property] ?? '').toLowerCase().startsWith(String(expected).toLowerCase());
    });
  }
  if (options?.orderBy?.length) {
    result = [...result].sort((first, second) => {
      for (const clause of options.orderBy ?? []) {
        const [property, direction = 'asc'] = clause.trim().split(/\s+/);
        const comparison = compareValues(
          (first as Record<string, unknown>)[property],
          (second as Record<string, unknown>)[property],
        );
        if (comparison !== 0) return direction.toLowerCase() === 'desc' ? -comparison : comparison;
      }
      return 0;
    });
  }
  return result;
};

const toLookupId = (value: unknown): unknown => {
  if (typeof value !== 'object' || value === null) return value;
  const lookup = value as Record<string, unknown>;
  return lookup.id ?? lookup.lookupId;
};

export class SharePointDataService<T extends SharePointRecord> {
  private readonly listKey: SharePointListKey;
  private readonly config: (typeof SHAREPOINT_LISTS)[SharePointListKey];
  private readonly sourceKey: SharePointSourceKey;

  constructor(listKey: SharePointListKey) {
    this.listKey = listKey;
    this.config = SHAREPOINT_LISTS[listKey];
    this.sourceKey = SOURCE_BY_LIST_KEY[listKey];
  }

  async getAll(options?: IOperationOptions): Promise<T[]> {
    const { items, columns } = await getSharePointItemsWithColumns(this.sourceKey);
    const mappings = resolveMappings(this.config.fields, columns, this.listKey);
    const records = items.map((item) => mapItem<T>(item, mappings));
    return applyOptions(records, options);
  }

  async getById(itemId: string): Promise<T> {
    const { item, columns } = await getSharePointItemWithColumns(this.sourceKey, itemId);
    return mapItem<T>(item, resolveMappings(this.config.fields, columns, this.listKey));
  }

  async create(fields: Record<string, unknown>): Promise<T> {
    const { item, columns } = await createSharePointItem(this.sourceKey, this.serializeFields(fields));
    return mapItem<T>(item, resolveMappings(this.config.fields, columns, this.listKey));
  }

  async update(itemId: string, fields: Record<string, unknown>): Promise<T> {
    const { item, columns } = await updateSharePointItem(this.sourceKey, itemId, this.serializeFields(fields));
    return mapItem<T>(item, resolveMappings(this.config.fields, columns, this.listKey));
  }

  async getMetadata() {
    return getSharePointSourceMetadata(this.sourceKey);
  }

  private serializeFields(fields: Record<string, unknown>): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    for (const [property, value] of Object.entries(fields)) {
      if (value === undefined) continue;
      const mapping = (this.config.fields as Record<string, SharePointFieldMapping>)[property];
      if (!mapping) throw new Error(`No SharePoint field mapping is configured for '${property}' in '${this.listKey}'.`);
      const fieldName = mapping.internalName ?? mapping.displayName ?? property;
      result[mapping.kind === 'lookup' ? `${fieldName}LookupId` : fieldName] =
        mapping.kind === 'lookup' ? toLookupId(value) : value;
    }
    return result;
  }
}