import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { AdminDashboardData } from "@/types";

function extractResponseData<T>(payload: unknown, key?: string): T {
  const response = payload as Record<string, unknown> | undefined;
  const data =
    response?.data && typeof response.data === "object"
      ? (response.data as Record<string, unknown>)
      : undefined;

  if (key) {
    const value = data?.[key] ?? response?.[key];

    if (value === undefined) {
      throw new Error(`Missing "${key}" in API response`);
    }

    return value as T;
  }

  return ((data ?? response) as T) ?? ({} as T);
}

async function fetchDashboard(endpoint: string): Promise<AdminDashboardData> {
  const response = await api.get<unknown>(endpoint);

  return {
    summary: extractResponseData<AdminDashboardData["summary"]>(
      response,
      "summary",
    ),
    recentReports: extractResponseData<AdminDashboardData["recentReports"]>(
      response,
      "recentReports",
    ),
    recentActivity: extractResponseData<AdminDashboardData["recentActivity"]>(
      response,
      "recentActivity",
    ),
  };
}

export function useAdminDashboard() {
  return useQuery<AdminDashboardData>({
    queryKey: ["admin-dashboard"],
    queryFn: async () => fetchDashboard("/admin/dashboard"),
  });
}

export function useSupervisorDashboard() {
  return useQuery<AdminDashboardData>({
    queryKey: ["supervisor-dashboard"],
    queryFn: async () => fetchDashboard("/dashboard/supervisor"),
  });
}

export function useTechnicianDashboard() {
  return useQuery<AdminDashboardData>({
    queryKey: ["technician-dashboard"],
    queryFn: async () => fetchDashboard("/dashboard/technician"),
  });
}
