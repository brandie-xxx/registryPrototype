import { useEffect, useState } from "react";
import { accessRequests } from "./api";
import { useResource } from "./useResource";

const loadCount = () => accessRequests.count();

/**
 * usePendingRequests — the badge count for the access-requests queue.
 *
 * Refetches when `refreshKey` changes (the approvals screen bumps it after a
 * decision) and once a minute, so a request that comes in is noticed without
 * leaving the page.
 */
export function usePendingRequests(enabled: boolean, refreshKey: number): number {
  const { data, reload } = useResource(`pending|${refreshKey}`, loadCount, { enabled });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    const timer = window.setInterval(() => setTick((value) => value + 1), 60_000);
    return () => window.clearInterval(timer);
  }, [enabled]);

  useEffect(() => {
    if (enabled) reload();
  }, [tick, reload, enabled]);

  return data?.pending ?? 0;
}
