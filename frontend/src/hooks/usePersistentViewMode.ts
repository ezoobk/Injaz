import { useState, useEffect } from 'react';

export function usePersistentViewMode<T extends string>(storageKey: string, defaultMode: T): [T, (mode: T) => void] {
  const [viewMode, setViewMode] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(storageKey);
      return item ? (item as T) : defaultMode;
    } catch (error) {
      console.warn(`Error reading localStorage key "${storageKey}":`, error);
      return defaultMode;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, viewMode);
    } catch (error) {
      console.warn(`Error setting localStorage key "${storageKey}":`, error);
    }
  }, [storageKey, viewMode]);

  return [viewMode, setViewMode];
}
