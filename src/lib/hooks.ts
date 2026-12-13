import { useEffect, useRef, useState, type DependencyList } from "react";
import { errorText } from "./format";

// Small data hook: one loader, explicit dependencies, manual reload.
export function useAsync<T>(loader: (signal: AbortSignal) => Promise<T>, deps: DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");
    loaderRef.current(controller.signal)
      .then(result => {
        if (active) setData(result);
      })
      .catch(error => {
        if (!active || (error as { name?: string }).name === "AbortError") return;
        setError(errorText(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  return {
    data,
    error,
    loading,
    reload: () => setVersion(value => value + 1),
    setData,
  };
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  async function run(action: () => Promise<unknown>) {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
      return true;
    } catch (error) {
      setError(errorText(error));
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return { busy, error, setError, run };
}

// Polls a lightweight endpoint so counts stay current without reloads.
export function usePolling(callback: () => void, intervalMs: number, enabled = true) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => callbackRef.current(), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, enabled]);
}
