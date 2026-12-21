"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getDashboardStats, getEventAdminStats } from "@/services";
import { toServiceError, type ServiceError, type ServiceResult } from "@/lib/supabase";
import type { DashboardStats, EventAdminStats } from "@/types/database.types";

export interface DashboardStatsData {
  dashboard: DashboardStats | null;
  events: EventAdminStats[];
}

function unwrap<T>(result: ServiceResult<T>): T {
  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

export function useDashboardStats(eventId?: string) {
  const [data, setData] = useState<DashboardStatsData>({
    dashboard: null,
    events: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ServiceError | null>(null);
  const requestId = useRef(0);

  const refetch = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setIsLoading(true);
    setError(null);

    try {
      const [dashboardResult, eventsResult] = await Promise.all([
        getDashboardStats(),
        getEventAdminStats(eventId),
      ]);
      const nextData = {
        dashboard: unwrap(dashboardResult),
        events: unwrap(eventsResult),
      };

      if (currentRequestId === requestId.current) {
        setData(nextData);
      }
    } catch (loadError) {
      if (currentRequestId === requestId.current) {
        setError(toServiceError(loadError));
      }
    } finally {
      if (currentRequestId === requestId.current) {
        setIsLoading(false);
      }
    }
  }, [eventId]);

  useEffect(() => {
    void Promise.resolve().then(refetch);
  }, [refetch]);

  return {
    data,
    isLoading,
    isMutating: false,
    error,
    refetch,
  };
}
