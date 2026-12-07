import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Keeps list filters in the URL so views are shareable and survive reloads.
 * Empty values are removed; changing any filter resets `page`.
 */
export function useUrlState<T extends Record<string, string>>(defaults: T) {
  const [params, setParams] = useSearchParams();
  const state = { ...defaults } as T;
  (Object.keys(defaults) as (keyof T)[]).forEach((k) => {
    const v = params.get(k as string);
    if (v !== null) (state as Record<string, string>)[k as string] = v;
  });
  const page = Number(params.get('page') ?? 0);
  const set = useCallback(
    (patch: Partial<T> & { page?: number }) => {
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(patch).forEach(([k, v]) => {
          if (k === 'page') return;
          if (v === '' || v == null) next.delete(k); else next.set(k, String(v));
        });
        if ('page' in patch && patch.page) next.set('page', String(patch.page)); else next.delete('page');
        return next;
      }, { replace: true });
    },
    [setParams],
  );
  return [state, set, page] as const;
}
