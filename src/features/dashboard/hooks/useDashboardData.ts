import { useState, useEffect, useCallback } from "react";
import type { SuperAdminDashboardData } from "../types/dashboard.types";
import { dashboardService } from "../services/dashboardService";
import { NOTIFICATION_UPDATED_EVENT } from "@/features/notification/utils/notificationEvents";

export function useDashboardData(role: string) {
  const [data, setData] = useState<SuperAdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);

  const fetchData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
      }
      setIsError(false);
      try {
        const result = await dashboardService.getDashboardData(role);
        setData(result);
      } catch {
        setIsError(true);
        if (!silent) {
          setData(dashboardService.getEmptyDashboardByRole(role));
        }
      } finally {
        if (!silent) {
          setIsLoading(false);
        }
      }
    },
    [role],
  );

  useEffect(() => {
    let isMounted = true;

    dashboardService
      .getDashboardData(role)
      .then((result) => {
        if (isMounted) {
          setData(result);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setIsError(true);
          setData(dashboardService.getEmptyDashboardByRole(role));
          setIsLoading(false);
        }
      });

    const handleNotificationUpdated = () => {
      void dashboardService
        .getDashboardData(role)
        .then((result) => {
          if (isMounted) {
            setData(result);
          }
        })
        .catch(() => {
          // Abaikan error silent refresh
        });
    };

    window.addEventListener(NOTIFICATION_UPDATED_EVENT, handleNotificationUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener(NOTIFICATION_UPDATED_EVENT, handleNotificationUpdated);
    };
  }, [role]);

  return {
    data: data ?? dashboardService.getEmptyDashboardByRole(role),
    isLoading,
    isError,
    refresh: () => fetchData(false),
  };
}
