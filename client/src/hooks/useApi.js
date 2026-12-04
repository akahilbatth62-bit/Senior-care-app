import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data from the API and tracks loading/error state.
 *   const { data, loading, error, reload } = useApi(() => bookingsApi.list(scope), [scope]);
 * WHY a hook? Almost every page needs the same "loading… / error / data" logic.
 *
 * - The request re-runs whenever a value in `deps` changes (like useEffect).
 * - reload() fetches again but keeps showing the old data meanwhile (no flicker after
 *   e.g. ticking a medication).
 */
export function useApi(fetcher, deps = []) {
  // Keep the latest fetcher in a ref so it never has to be a dependency itself.
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const key = JSON.stringify(deps);
  const [state, setState] = useState({ key: null, data: null, error: null });

  const run = useCallback(async (forKey, isActive = () => true) => {
    try {
      const data = await fetcherRef.current();
      if (isActive()) setState({ key: forKey, data, error: null });
    } catch (error) {
      if (isActive()) setState({ key: forKey, data: null, error });
    }
  }, []);

  useEffect(() => {
    // Ignore answers that arrive after the deps changed or the component unmounted.
    let active = true;
    run(key, () => active);
    return () => {
      active = false;
    };
  }, [key, run]);

  const reload = useCallback(() => run(key), [key, run]);

  // "loading" = we have no answer yet for the CURRENT deps.
  const loading = state.key !== key;
  return {
    data: loading ? null : state.data,
    error: loading ? null : state.error,
    loading,
    reload,
  };
}
