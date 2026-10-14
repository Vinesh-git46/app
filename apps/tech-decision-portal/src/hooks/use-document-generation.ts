/**
 * Document Generation Hook
 * 
 * React hook for generating Word documents from submission data
 * and emailing them to users via Power Automate.
 */

import { useState, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  generateAndEmailDocument,
  isDocumentGenerationAvailable,
  type DocumentGenerationInput,
  type DocumentGenerationOptions,
  type DocumentGenerationResult,
} from '@/lib/power-automate-document-generator';

export type GenerationStatus = 'idle' | 'generating' | 'sending' | 'complete' | 'error';

export interface UseDocumentGenerationState {
  status: GenerationStatus;
  result: DocumentGenerationResult | null;
  error: string | null;
  isAvailable: boolean | null;
}

export interface UseDocumentGenerationOptions {
  onSuccess?: (result: DocumentGenerationResult) => void;
  onError?: (error: Error) => void;
  defaultOptions?: DocumentGenerationOptions;
}

export function useDocumentGeneration(hookOptions: UseDocumentGenerationOptions = {}) {
  const { onSuccess, onError, defaultOptions } = hookOptions;

  const [state, setState] = useState<UseDocumentGenerationState>({
    status: 'idle',
    result: null,
    error: null,
    isAvailable: null,
  });

  // Check availability
  const checkAvailability = useCallback(async () => {
    try {
      const available = await isDocumentGenerationAvailable();
      setState(prev => ({ ...prev, isAvailable: available }));
      return available;
    } catch {
      setState(prev => ({ ...prev, isAvailable: false }));
      return false;
    }
  }, []);

  // Main generation mutation
  const generateMutation = useMutation({
    mutationFn: async ({
      input,
      options,
    }: {
      input: DocumentGenerationInput;
      options?: DocumentGenerationOptions;
    }) => {
      // Stage 1: Generating document
      setState(prev => ({ ...prev, status: 'generating', error: null }));
      
      // Call Power Automate
      const result = await generateAndEmailDocument(input, {
        ...defaultOptions,
        ...options,
      });
      
      if (!result.success) {
        throw new Error(result.error || 'Document generation failed');
      }
      
      // Stage 2: Complete
      setState(prev => ({
        ...prev,
        status: 'complete',
        result,
      }));
      
      return result;
    },
    onSuccess: (result) => {
      onSuccess?.(result);
    },
    onError: (error: Error) => {
      setState(prev => ({
        ...prev,
        status: 'error',
        error: error.message,
      }));
      onError?.(error);
    },
  });

  // Generate and email document
  const generate = useCallback(
    (input: DocumentGenerationInput, options?: DocumentGenerationOptions) => {
      setState({
        status: 'idle',
        result: null,
        error: null,
        isAvailable: state.isAvailable,
      });
      return generateMutation.mutateAsync({ input, options });
    },
    [generateMutation, state.isAvailable]
  );

  // Reset state
  const reset = useCallback(() => {
    setState({
      status: 'idle',
      result: null,
      error: null,
      isAvailable: state.isAvailable,
    });
  }, [state.isAvailable]);

  return {
    ...state,
    generate,
    reset,
    checkAvailability,
    isGenerating: generateMutation.isPending,
  };
}
