import { useCallback, useEffect, useState, type DependencyList } from "react";
import { getErrorMessage } from "@/lib/api";

/** Loads data on mount and whenever `deps` change. Late answers to an old request are ignored. */
export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const control = new AbortController();
    setState((s) => ({ ...s, loading: true, error: undefined }));
    load(control.signal).then(
      (data) => !control.signal.aborted && setState({ data, loading: false }),
      (e) => !control.signal.aborted && setState((s) => ({ ...s, error: getErrorMessage(e), loading: false })),
    );
    return () => control.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: useCallback(() => setTick((t) => t + 1), []) };
}
