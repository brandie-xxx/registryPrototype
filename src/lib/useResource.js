import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "./api";

function describe(error) {
  if (error instanceof ApiError) return error.message;
  return "Something went wrong loading this view.";
}

/**
 * useResource — fetch once on mount and whenever `key` changes, with a manual
 * refresh. Returns { data, error, loading, reload }. Failures surface as text
 * for the operator, never as a thrown render error.
 *
 * `loader` may be a new function on every render; it is captured at effect
 * time, so only `key` decides when a refetch happens.
 *
 *   const key = `${q}|${status}`;
 *   const { data, loading, error, reload } = useResource(key, () => records.list({ q, status }));
 */
export function useResource(key, loader, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: enabled });
  const [attempt, setAttempt] = useState(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    let live = true;
    // `loading` is true for the first paint and again after reload(); a key
    // change simply replaces the data when the new response arrives.
    loader()
      .then((data) => {
        if (live) setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (live) setState({ data: null, error: describe(error), loading: false });
      });
    return () => {
      live = false;
    };
    // Refetch only when the key, the retry counter or availability changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt, enabled]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, reload };
}

/**
 * useAction — wraps a mutation with pending/error state. Errors are kept so a
 * form can show them, and re-thrown so the caller can decide what happens next.
 */
export function useAction(action) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  const run = useCallback(
    async (...args) => {
      setPending(true);
      setError(null);
      try {
        return await action(...args);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "That action could not be completed.",
        );
        throw err;
      } finally {
        setPending(false);
      }
    },
    [action],
  );

  return { run, pending, error, clearError: () => setError(null) };
}
