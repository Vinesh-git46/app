/**
 * Document Extraction Hook
 * 
 * React hook for AI-powered document extraction with:
 * - Power Automate integration (Azure AI Document Intelligence / OpenAI)
 * - Local extraction fallback
 * - Progress tracking and error handling
 */

import { useState, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  extractDocumentHybrid,
  extractDocumentViaPowerAutomate,
  isPowerAutomateAvailable,
  type HybridExtractionResult,
  type ExtractDocumentOptions,
} from '@/lib/power-automate-extractor';
import { processAutofill, type AutofillResult } from '@/lib/autofill-service';

export type ExtractionMethod = 'hybrid' | 'power-automate' | 'local';
export type ExtractionStatus = 'idle' | 'uploading' | 'parsing' | 'extracting' | 'mapping' | 'complete' | 'error';

export interface UseDocumentExtractionOptions {
  method?: ExtractionMethod;
  powerAutomateOptions?: ExtractDocumentOptions;
  onSuccess?: (result: HybridExtractionResult | AutofillResult) => void;
  onError?: (error: Error) => void;
}

export interface DocumentExtractionState {
  status: ExtractionStatus;
  progress: number;
  result: HybridExtractionResult | AutofillResult | null;
  error: string | null;
  isPowerAutomateAvailable: boolean | null;
  usedMethod: 'power-automate' | 'local' | null;
}

export function useDocumentExtraction(options: UseDocumentExtractionOptions = {}) {
  const {
    method = 'hybrid',
    powerAutomateOptions,
    onSuccess,
    onError,
  } = options;

  const [state, setState] = useState<DocumentExtractionState>({
    status: 'idle',
    progress: 0,
    result: null,
    error: null,
    isPowerAutomateAvailable: null,
    usedMethod: null,
  });

  // Check Power Automate availability
  const checkAvailability = useCallback(async () => {
    try {
      const available = await isPowerAutomateAvailable();
      setState(prev => ({ ...prev, isPowerAutomateAvailable: available }));
      return available;
    } catch {
      setState(prev => ({ ...prev, isPowerAutomateAvailable: false }));
      return false;
    }
  }, []);

  // Main extraction mutation
  const extractMutation = useMutation({
    mutationFn: async (file: File) => {
      // Stage 1: Uploading
      setState(prev => ({ ...prev, status: 'uploading', progress: 10, error: null }));
      await new Promise(r => setTimeout(r, 100));

      // Stage 2: Parsing
      setState(prev => ({ ...prev, status: 'parsing', progress: 25 }));

      let result: HybridExtractionResult | AutofillResult;
      let usedMethod: 'power-automate' | 'local';

      if (method === 'hybrid') {
        // Try hybrid extraction (Power Automate first, then local fallback)
        setState(prev => ({ ...prev, status: 'extracting', progress: 50 }));
        
        const hybridResult = await extractDocumentHybrid(file, {
          ...powerAutomateOptions,
          preferPowerAutomate: true,
        });
        
        result = hybridResult;
        usedMethod = hybridResult.source === 'power-automate' ? 'power-automate' : 'local';

      } else if (method === 'power-automate') {
        // Power Automate only
        setState(prev => ({ ...prev, status: 'extracting', progress: 50 }));
        
        const paResult = await extractDocumentViaPowerAutomate(file, powerAutomateOptions);
        
        if (!paResult.success) {
          throw new Error(paResult.error || 'Power Automate extraction failed');
        }
        
        result = {
          success: paResult.success,
          fields: paResult.fields,
          allAnswers: paResult.allAnswers,
          source: 'power-automate',
          aiModel: paResult.source,
          processingTimeMs: paResult.processingTimeMs,
          warnings: paResult.warnings,
        };
        usedMethod = 'power-automate';

      } else {
        // Local extraction only
        setState(prev => ({ ...prev, status: 'extracting', progress: 50 }));
        
        const localResult = await processAutofill(file, {
          maxRetries: 3,
          minConfidence: 0.25,
        });
        
        result = localResult;
        usedMethod = 'local';
      }

      // Stage 3: Mapping
      setState(prev => ({ ...prev, status: 'mapping', progress: 80 }));
      await new Promise(r => setTimeout(r, 100));

      // Stage 4: Complete
      setState(prev => ({
        ...prev,
        status: 'complete',
        progress: 100,
        result,
        usedMethod,
      }));

      return { result, usedMethod };
    },
    onSuccess: (data) => {
      onSuccess?.(data.result);
    },
    onError: (error: Error) => {
      setState(prev => ({
        ...prev,
        status: 'error',
        error: error.message,
        progress: 0,
      }));
      onError?.(error);
    },
  });

  // Extract document
  const extract = useCallback((file: File) => {
    setState({
      status: 'idle',
      progress: 0,
      result: null,
      error: null,
      isPowerAutomateAvailable: state.isPowerAutomateAvailable,
      usedMethod: null,
    });
    return extractMutation.mutateAsync(file);
  }, [extractMutation, state.isPowerAutomateAvailable]);

  // Reset state
  const reset = useCallback(() => {
    setState({
      status: 'idle',
      progress: 0,
      result: null,
      error: null,
      isPowerAutomateAvailable: state.isPowerAutomateAvailable,
      usedMethod: null,
    });
  }, [state.isPowerAutomateAvailable]);

  return {
    ...state,
    extract,
    reset,
    checkAvailability,
    isExtracting: extractMutation.isPending,
  };
}
