/**
 * Power Automate Document Extraction Service
 * 
 * Integrates with Power Automate flows for AI-powered document extraction using:
 * - Azure AI Document Intelligence (recommended)
 * - OpenAI GPT via AI Builder
 * 
 * The flow accepts document content (base64) and returns structured JSON
 * with extracted form field values.
 */

import { type FormFieldKey, FORM_FIELD_QUESTIONS } from './form-field-questions';
import { type AutofillField, type ExtractedAnswer } from './autofill-service';

// =============================================================================
// TYPES
// =============================================================================

export interface PowerAutomateExtractionResult {
  success: boolean;
  fields: AutofillField[];
  allAnswers: ExtractedAnswer[];
  source: 'azure-document-intelligence' | 'openai-gpt' | 'ai-builder';
  processingTimeMs: number;
  rawResponse?: PowerAutomateResponse;
  error?: string;
  warnings: string[];
}

export interface PowerAutomateResponse {
  title?: string;
  description?: string;
  problemStatement?: string;
  solutionOptions?: string;
  strategicGoals?: string[];
  risks?: string[];
  costs?: string;
  budgetNeeded?: number;
  totalBenefits?: number;
  commercialModel?: string;
  governanceStructure?: string;
  iterationPlan?: string;
  deploymentPlan?: string;
  trainingNeeds?: string;
  changeManagement?: string;
  stakeholders?: string;
  pilotDuration?: number;
  implementationPlan?: string;
  // Metadata from AI extraction
  _confidence?: Record<string, number>;
  _source?: string;
  _extractionModel?: string;
}

export interface ExtractDocumentOptions {
  flowId?: string;
  useAzureDocIntelligence?: boolean;
  useOpenAI?: boolean;
  timeout?: number;
}

const DEFAULT_OPTIONS: Required<ExtractDocumentOptions> = {
  flowId: 'document-extraction-flow',
  useAzureDocIntelligence: true,
  useOpenAI: false,
  timeout: 60000, // 60 seconds for AI processing
};

// Field mapping from Power Automate response to form fields
const RESPONSE_FIELD_MAPPING: Record<string, FormFieldKey> = {
  title: 'title',
  description: 'description',
  problemStatement: 'problemStatement',
  solutionOptions: 'solutionOptions',
  budgetNeeded: 'budgetNeeded',
  totalBenefits: 'totalBenefits',
  costs: 'budgetNeeded', // Alias
  commercialModel: 'commercialModel',
  governanceStructure: 'governanceStructure',
  iterationPlan: 'iterationPlan',
  deploymentPlan: 'deploymentPlan',
  trainingNeeds: 'trainingNeeds',
  changeManagement: 'changeManagement',
  stakeholders: 'stakeholders',
  pilotDuration: 'pilotDuration',
  implementationPlan: 'deploymentPlan', // Alias
};

// =============================================================================
// POWER AUTOMATE FLOW INTEGRATION
// =============================================================================

/**
 * Convert file to base64 string for Power Automate
 */
async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data URL prefix (e.g., "data:application/pdf;base64,")
      const base64 = result.split(',')[1] || result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Call Power Automate flow for document extraction
 * 
 * The flow should:
 * 1. Receive file content (base64) and filename
 * 2. Use Azure AI Document Intelligence or OpenAI to extract text
 * 3. Parse the content and map to form fields
 * 4. Return structured JSON with extracted values
 * 
 * CONFIGURATION:
 * Set VITE_POWER_AUTOMATE_FLOW_URL environment variable to point to your flow HTTP trigger
 */
export async function extractDocumentViaPowerAutomate(
  file: File,
  options: ExtractDocumentOptions = {}
): Promise<PowerAutomateExtractionResult> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const startTime = performance.now();
  const warnings: string[] = [];

  try {
    // Convert file to base64
    const base64Content = await fileToBase64(file);
    const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
    const mimeType = file.type || 'application/octet-stream';

    // Build request payload for Power Automate flow
    const flowInput = {
      fileName: file.name,
      fileContent: base64Content,
      fileExtension,
      mimeType,
      extractionOptions: {
        useAzureDocIntelligence: opts.useAzureDocIntelligence,
        useOpenAI: opts.useOpenAI,
        formFields: Object.keys(FORM_FIELD_QUESTIONS),
        fieldQuestions: Object.entries(FORM_FIELD_QUESTIONS).map(([key, q]) => ({
          fieldKey: key,
          question: q.question,
          type: q.type,
          hints: q.hints.slice(0, 5),
        })),
      },
    };

    // Call the Power Automate flow via HTTP trigger
    let response: PowerAutomateResponse;
    
    try {
      const flowResponse = await invokeFlowHttp<PowerAutomateResponse>({
        flowId: opts.flowId,
        input: flowInput,
        timeout: opts.timeout,
      });
      
      response = flowResponse;
    } catch (flowError) {
      // If Power Automate flow fails, throw to trigger fallback
      // Don't log if it's a silent "not configured" error
      const isSilent = flowError instanceof Error && (flowError as Error & { silent?: boolean }).silent;
      if (!isSilent) {
        console.error('Power Automate flow error:', flowError);
      }
      throw new Error(
        flowError instanceof Error 
          ? flowError.message 
          : 'Power Automate flow failed to process document'
      );
    }

    // Map response to form fields
    const { fields, allAnswers } = mapResponseToFields(response, warnings);

    // Determine source based on response metadata
    let source: PowerAutomateExtractionResult['source'] = 'azure-document-intelligence';
    if (response._source === 'openai' || opts.useOpenAI) {
      source = 'openai-gpt';
    } else if (response._source === 'ai-builder') {
      source = 'ai-builder';
    }

    return {
      success: true,
      fields,
      allAnswers,
      source,
      processingTimeMs: performance.now() - startTime,
      rawResponse: response,
      warnings,
    };

  } catch (error) {
    // Only log actual errors, not expected "not configured" fallbacks
    const isSilent = error instanceof Error && 
      (error.message === 'FLOW_NOT_CONFIGURED' || (error as Error & { silent?: boolean }).silent);
    if (!isSilent) {
      console.error('Power Automate extraction error:', error);
    }
    return {
      success: false,
      fields: [],
      allAnswers: [],
      source: 'azure-document-intelligence',
      processingTimeMs: performance.now() - startTime,
      error: error instanceof Error ? error.message : 'Unknown error during extraction',
      warnings,
    };
  }
}

/**
 * HTTP-based flow invocation (works with Power Automate HTTP triggers)
 * In production, this would call the actual Power Automate HTTP trigger URL
 */
interface FlowInvocationOptions<T extends Record<string, unknown> = Record<string, unknown>> {
  flowId: string;
  input: T;
  timeout?: number;
}

async function invokeFlowHttp<TResponse>(
  options: FlowInvocationOptions
): Promise<TResponse> {
  // Get flow URL from environment or use a placeholder
  const flowBaseUrl = import.meta.env.VITE_POWER_AUTOMATE_FLOW_URL || null;
  
  if (!flowBaseUrl) {
    // No flow URL configured - silently signal to use fallback
    const notConfiguredError = new Error('FLOW_NOT_CONFIGURED');
    (notConfiguredError as Error & { silent?: boolean }).silent = true;
    throw notConfiguredError;
  }
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeout || 60000);
  
  try {
    const response = await fetch(flowBaseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        flowId: options.flowId,
        ...options.input,
      }),
      signal: controller.signal,
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Flow returned ${response.status}: ${errorText}`);
    }
    
    return await response.json() as TResponse;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Map Power Automate response to form field format
 */
function mapResponseToFields(
  response: PowerAutomateResponse,
  warnings: string[]
): { fields: AutofillField[]; allAnswers: ExtractedAnswer[] } {
  const fields: AutofillField[] = [];
  const allAnswers: ExtractedAnswer[] = [];
  const confidences = response._confidence || {};

  // Process all form field questions
  for (const [fieldKey, question] of Object.entries(FORM_FIELD_QUESTIONS)) {
    const fk = fieldKey as FormFieldKey;
    
    // Find the response value for this field
    let responseValue: string | number | string[] | undefined;
    
    // Check direct mapping
    if (fieldKey in response) {
      responseValue = (response as Record<string, unknown>)[fieldKey] as string | number | string[];
    }
    
    // Check alias mappings
    for (const [responseKey, mappedField] of Object.entries(RESPONSE_FIELD_MAPPING)) {
      if (mappedField === fk && responseKey in response && responseValue === undefined) {
        responseValue = (response as Record<string, unknown>)[responseKey] as string | number | string[];
      }
    }

    // Get confidence score for this field (default to 0.8 for AI extraction)
    const confidence = confidences[fieldKey] ?? 0.8;
    
    // Create answer entry
    const hasValue = responseValue !== undefined && responseValue !== null && responseValue !== '';
    
    const answer: ExtractedAnswer = {
      fieldKey: fk,
      question: question.question,
      answer: hasValue ? normalizeResponseValue(responseValue, question.type) : null,
      rawExtract: hasValue ? String(responseValue) : 'NOT_FOUND',
      confidence: hasValue ? confidence : 0,
      source: 'text',
      sourceSnippet: hasValue ? `AI extracted: ${String(responseValue).slice(0, 200)}` : '',
      normalized: false,
      notFound: !hasValue,
    };
    
    allAnswers.push(answer);
    
    // Add to fields if value exists
    if (hasValue && answer.answer !== null) {
      fields.push({
        fieldKey: fk,
        value: answer.answer,
        rawValue: String(responseValue),
        confidence,
        source: 'text',
        sourceSnippet: `AI extracted: ${String(responseValue).slice(0, 200)}`,
        normalized: false,
      });
    }
  }

  // Add warnings for low confidence fields
  const lowConfidenceFields = fields.filter(f => f.confidence < 0.5);
  if (lowConfidenceFields.length > 0) {
    warnings.push(
      `${lowConfidenceFields.length} field(s) have lower confidence and should be reviewed.`
    );
  }

  const notFoundCount = allAnswers.filter(a => a.notFound).length;
  if (notFoundCount > 0) {
    warnings.push(
      `${notFoundCount} field(s) could not be extracted from the document.`
    );
  }

  return { fields, allAnswers };
}

/**
 * Normalize response value to expected type
 */
function normalizeResponseValue(
  value: string | number | string[] | undefined,
  expectedType: 'text' | 'number'
): string | number | null {
  if (value === undefined || value === null) return null;
  
  if (expectedType === 'number') {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      // Parse currency and number formats
      const cleaned = value.replace(/[^\d.,-]/g, '').replace(/,/g, '');
      const num = parseFloat(cleaned);
      if (!isNaN(num)) {
        // Handle multipliers
        const lowerVal = value.toLowerCase();
        if (/million|m\b/.test(lowerVal) && num < 1000) return num * 1_000_000;
        if (/billion|b\b/.test(lowerVal) && num < 1000) return num * 1_000_000_000;
        if (/thousand|k\b/.test(lowerVal) && num < 10000) return num * 1_000;
        return num;
      }
    }
    return null;
  }
  
  // Text type
  if (Array.isArray(value)) {
    return value.join(', ');
  }
  
  return String(value).trim();
}

// =============================================================================
// HYBRID EXTRACTION (Power Automate + Local Fallback)
// =============================================================================

import { processAutofill, type AutofillResult } from './autofill-service';

export interface HybridExtractionResult {
  success: boolean;
  fields: AutofillField[];
  allAnswers: ExtractedAnswer[];
  source: 'power-automate' | 'local';
  aiModel?: 'azure-document-intelligence' | 'openai-gpt' | 'ai-builder';
  processingTimeMs: number;
  warnings: string[];
  error?: string;
}

/**
 * Hybrid extraction with Power Automate as primary and local extraction as fallback
 * 
 * Workflow:
 * 1. Try Power Automate flow with Azure AI Document Intelligence
 * 2. If that fails, fall back to local extraction
 * 3. Return unified result format
 */
export async function extractDocumentHybrid(
  file: File,
  options: ExtractDocumentOptions & { preferPowerAutomate?: boolean } = {}
): Promise<HybridExtractionResult> {
  const startTime = performance.now();
  const warnings: string[] = [];
  const preferPowerAutomate = options.preferPowerAutomate ?? true;

  // Try Power Automate first if preferred
  if (preferPowerAutomate) {
    try {
      const paResult = await extractDocumentViaPowerAutomate(file, options);
      
      if (paResult.success && paResult.fields.length > 0) {
        return {
          success: true,
          fields: paResult.fields,
          allAnswers: paResult.allAnswers,
          source: 'power-automate',
          aiModel: paResult.source,
          processingTimeMs: performance.now() - startTime,
          warnings: [...paResult.warnings, 'Fields extracted using AI Document Intelligence'],
        };
      }
      
      // Power Automate succeeded but found no fields, try local
      warnings.push('AI extraction found no fields, falling back to local extraction');
    } catch (error) {
      // Power Automate failed, will fall back to local
      console.warn('Power Automate extraction failed, using local extraction:', error);
      warnings.push('AI extraction unavailable, using local extraction');
    }
  }

  // Fall back to local extraction
  try {
    const localResult: AutofillResult = await processAutofill(file, {
      maxRetries: 3,
      minConfidence: 0.25,
    });

    if (localResult.success) {
      return {
        success: true,
        fields: localResult.fields,
        allAnswers: localResult.allAnswers,
        source: 'local',
        processingTimeMs: performance.now() - startTime,
        warnings: [...warnings, ...localResult.warnings],
      };
    }

    return {
      success: false,
      fields: [],
      allAnswers: [],
      source: 'local',
      processingTimeMs: performance.now() - startTime,
      warnings,
      error: localResult.error || 'Could not extract content from document',
    };

  } catch (error) {
    return {
      success: false,
      fields: [],
      allAnswers: [],
      source: 'local',
      processingTimeMs: performance.now() - startTime,
      warnings,
      error: error instanceof Error ? error.message : 'Extraction failed',
    };
  }
}

/**
 * Check if Power Automate is available for document extraction
 */
export async function isPowerAutomateAvailable(): Promise<boolean> {
  const flowBaseUrl = import.meta.env.VITE_POWER_AUTOMATE_FLOW_URL || null;
  
  if (!flowBaseUrl) {
    return false;
  }
  
  try {
    // Try a simple health check ping
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    try {
      const response = await fetch(flowBaseUrl, {
        method: 'OPTIONS',
        signal: controller.signal,
      });
      return response.ok || response.status === 405; // 405 means endpoint exists but doesn't support OPTIONS
    } finally {
      clearTimeout(timeoutId);
    }
  } catch {
    return false;
  }
}
