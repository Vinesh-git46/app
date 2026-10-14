import { useEffect, useRef, useCallback } from 'react';
import type { UseFormReturn, FieldValues } from 'react-hook-form';
import { toast } from 'sonner';

const STORAGE_KEY_PREFIX = 'form-autosave';
const DEBOUNCE_MS = 1000; // Save 1 second after last change

interface AutoSaveOptions {
  /** Unique key for this form (used in localStorage key) */
  formKey: string;
  /** Whether to show toast notifications */
  showToasts?: boolean;
  /** Fields to exclude from auto-save (e.g., sensitive data) */
  excludeFields?: string[];
  /** Whether auto-save is enabled */
  enabled?: boolean;
}

interface SavedFormData<T> {
  data: Partial<T>;
  savedAt: string;
  version: number;
}

const CURRENT_VERSION = 1;

/**
 * Hook to automatically save form data to localStorage as the user types.
 * Restores saved data on mount if available.
 */
export function useFormAutoSave<T extends FieldValues>(
  form: UseFormReturn<T>,
  options: AutoSaveOptions
) {
  const { formKey, showToasts = false, excludeFields = [], enabled = true } = options;
  const storageKey = `${STORAGE_KEY_PREFIX}-${formKey}`;
  const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasRestoredRef = useRef(false);
  const lastSavedDataRef = useRef<string>('');

  // Filter out excluded fields from data
  const filterData = useCallback((data: T): Partial<T> => {
    if (excludeFields.length === 0) return data;
    
    const filtered = { ...data };
    for (const field of excludeFields) {
      delete (filtered as Record<string, unknown>)[field];
    }
    return filtered;
  }, [excludeFields]);

  // Save form data to localStorage
  const saveToStorage = useCallback((data: T) => {
    if (!enabled) return;
    
    try {
      const filteredData = filterData(data);
      const dataString = JSON.stringify(filteredData);
      
      // Skip save if data hasn't changed
      if (dataString === lastSavedDataRef.current) return;
      
      const saveData: SavedFormData<T> = {
        data: filteredData,
        savedAt: new Date().toISOString(),
        version: CURRENT_VERSION,
      };
      
      localStorage.setItem(storageKey, JSON.stringify(saveData));
      lastSavedDataRef.current = dataString;
      
      if (showToasts) {
        toast.success('Draft saved', { duration: 2000 });
      }
    } catch (error) {
      console.error('Failed to save form data to localStorage:', error);
    }
  }, [enabled, filterData, storageKey, showToasts]);

  // Load saved data from localStorage
  const loadFromStorage = useCallback((): Partial<T> | null => {
    if (!enabled) return null;
    
    try {
      const stored = localStorage.getItem(storageKey);
      if (!stored) return null;
      
      const parsed: SavedFormData<T> = JSON.parse(stored);
      
      // Version check for future compatibility
      if (parsed.version !== CURRENT_VERSION) {
        console.warn('Form auto-save version mismatch, clearing old data');
        localStorage.removeItem(storageKey);
        return null;
      }
      
      return parsed.data;
    } catch (error) {
      console.error('Failed to load form data from localStorage:', error);
      return null;
    }
  }, [enabled, storageKey]);

  // Clear saved data from localStorage
  const clearSavedData = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
      lastSavedDataRef.current = '';
    } catch (error) {
      console.error('Failed to clear form data from localStorage:', error);
    }
  }, [storageKey]);

  // Check if there's saved data available
  const hasSavedData = useCallback((): boolean => {
    if (!enabled) return false;
    try {
      return localStorage.getItem(storageKey) !== null;
    } catch {
      return false;
    }
  }, [enabled, storageKey]);

  // Get the timestamp of the last save
  const getLastSavedTime = useCallback((): Date | null => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (!stored) return null;
      
      const parsed: SavedFormData<T> = JSON.parse(stored);
      return new Date(parsed.savedAt);
    } catch {
      return null;
    }
  }, [storageKey]);

  // Restore saved data to form (only on initial mount)
  useEffect(() => {
    if (!enabled || hasRestoredRef.current) return;
    hasRestoredRef.current = true;
    
    const savedData = loadFromStorage();
    if (savedData && Object.keys(savedData).length > 0) {
      // Use reset to restore all saved values
      const currentDefaults = form.getValues();
      form.reset({ ...currentDefaults, ...savedData } as T, {
        keepDefaultValues: true,
      });
      
      const lastSaved = getLastSavedTime();
      if (lastSaved && showToasts) {
        const timeAgo = getRelativeTimeString(lastSaved);
        toast.info(`Draft restored from ${timeAgo}`, { duration: 4000 });
      }
    }
  }, [enabled, form, loadFromStorage, getLastSavedTime, showToasts]);

  // Subscribe to form changes and debounce save
  useEffect(() => {
    if (!enabled) return;
    
    const subscription = form.watch((data) => {
      // Clear existing timeout
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
      
      // Set new debounced save
      debounceTimeout.current = setTimeout(() => {
        saveToStorage(data as T);
      }, DEBOUNCE_MS);
    });
    
    return () => {
      subscription.unsubscribe();
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, [enabled, form, saveToStorage]);

  // Cleanup on unmount - save any pending data
  useEffect(() => {
    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
        // Final save on unmount
        saveToStorage(form.getValues());
      }
    };
  }, [form, saveToStorage]);

  return {
    clearSavedData,
    hasSavedData,
    getLastSavedTime,
    saveNow: () => saveToStorage(form.getValues()),
  };
}

// Helper function to get relative time string
function getRelativeTimeString(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  
  return date.toLocaleDateString();
}
