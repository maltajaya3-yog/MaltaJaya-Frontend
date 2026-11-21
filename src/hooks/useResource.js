import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Memuat data dari API. Data lama dipertahankan saat memuat ulang agar tampilan tidak berkedip.
 * `fetcher` boleh berubah tiap render; pemuatan ulang hanya dipicu oleh `deps` (nilai primitif)
 * atau `reload()`.
 */
export function useResource(fetcher, deps = []) {
  const [tick, setTick] = useState(0);
  const requestKey = JSON.stringify([...deps, tick]);
  const [state, setState] = useState({ data: null, error: null, key: null });
  const fetcherRef = useRef(fetcher);

  useLayoutEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    let alive = true;
    fetcherRef
      .current()
      .then((data) => alive && setState({ data, error: null, key: requestKey }))
      .catch((error) => alive && setState((s) => ({ ...s, error, key: requestKey })));
    return () => {
      alive = false;
    };
  }, [requestKey]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const loading = state.key !== requestKey;
  return { data: state.data, error: loading ? null : state.error, loading, reload };
}
