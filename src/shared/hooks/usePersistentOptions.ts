import {useEffect, useState, type Dispatch, type SetStateAction} from 'react';
import {logFeatureError} from '../utils/logger';

export function usePersistentOptions<T extends object>(
  storageKey: string,
  defaults: T,
): [T, Dispatch<SetStateAction<T>>] {
  const [options, setOptions] = useState<T>(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (!saved) return defaults;
      const parsed: unknown = JSON.parse(saved);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return defaults;
      return {...defaults, ...parsed};
    } catch (error) {
      logFeatureError('settings', `load:${storageKey}`, error);
      return defaults;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(options));
    } catch (error) {
      logFeatureError('settings', `save:${storageKey}`, error);
    }
  }, [options, storageKey]);

  return [options, setOptions];
}
