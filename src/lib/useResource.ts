import { useCallback, useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { ApiError } from "./api";

function describe(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Something went wrong loading this view.";
}

export interface Resource<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  reload: () => void;
}

/**
 * useResource — fetch once on mount and whenever `key` changes, with a manual
 * refresh. Failures surface as text for the operator, never as a thrown render
 * error.
 *
 * `loader` may be a new function on every render; it is captured at effect
 * time, so only `key` decides when a refetch happens.
 *
 *   const key = `${q}|${status}`;
 *   const { data, loading, error, reload } = useResource(key, () => records.list({ q, status }));
 */
export function useResource<T>(
  key: string,
  loader: () => Promise<T>,
  { enabled = true }: { enabled?: boolean } = {},
): Resource<T> {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>(
    { data: null, error: null, loading: enabled },
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    let live = true;
    // `loading` is true for the first paint and again after reload(); a key
    // change simply replaces the data when the new response arrives.
    loader()
      .then((data) => {
        if (live) setState({ data, error: null, loading: false });
      })
      .catch((error: unknown) => {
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

export interface Action<Args extends unknown[], Result> {
  run: (...args: Args) => Promise<Result>;
  pending: boolean;
  error: string | null;
  clearError: () => void;
}

/**
 * useAction — wraps a mutation with pending/error state. Errors are kept so a
 * form can show them, and re-thrown so the caller can decide what happens next.
 */
export function useAction<Args extends unknown[], Result>(
  action: (...args: Args) => Promise<Result>,
): Action<Args, Result> {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (...args: Args) => {
      setPending(true);
      setError(null);
      try {
        return await action(...args);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "That action could not be completed.");
        throw err;
      } finally {
        setPending(false);
      }
    },
    [action],
  );

  return { run, pending, error, clearError: () => setError(null) };
}

/** For components that accept a setter passed down from a container. */
export type Setter<T> = Dispatch<SetStateAction<T>>;
