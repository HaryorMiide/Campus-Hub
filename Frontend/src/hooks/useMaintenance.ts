import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type {
  CreateMaintenanceRequest,
  MaintenanceTask,
  UpdateMaintenanceRequest,
} from "@/types";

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

export function useMaintenances() {
  return useQuery<MaintenanceTask[]>({
    queryKey: ["maintenances"],
    queryFn: async () => {
      const response = await api.get<unknown>("/maintenance");
      return extractResponseData<MaintenanceTask[]>(response, "maintenances");
    },
  });
}

export function useMaintenance(id: string, enabled = true) {
  return useQuery<MaintenanceTask>({
    queryKey: ["maintenance", id],
    queryFn: async () => {
      const response = await api.get<unknown>(`/maintenance/${id}`);
      return extractResponseData<MaintenanceTask>(response, "maintenance");
    },
    enabled: !!id && enabled,
  });
}

export function useCreateMaintenance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateMaintenanceRequest) => {
      const response = await api.post<unknown>("/maintenance", data);
      return extractResponseData<MaintenanceTask>(response, "maintenance");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenances"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["supervisor-dashboard"] });
    },
  });
}

export function useConvertIncidentToMaintenance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      incidentId,
      data,
    }: {
      incidentId: string;
      data: {
        title?: string;
        description?: string;
        type?: string;
        priority: string;
        buildingId?: string;
        locationDetail?: string;
        assignedToId?: string;
        scheduledDate?: string;
        status?: string;
        progress?: number;
      };
    }) => {
      const response = await api.post<unknown>(
        `/maintenance/from-incident/${incidentId}`,
        data,
      );
      return extractResponseData<MaintenanceTask>(response, "maintenance");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenances"] });
      queryClient.invalidateQueries({ queryKey: ["admin-incidents"] });
      queryClient.invalidateQueries({ queryKey: ["supervisor-incidents"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["supervisor-dashboard"] });
    },
  });
}

export function useUpdateMaintenance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      maintenanceId,
      data,
    }: {
      maintenanceId: string;
      data: UpdateMaintenanceRequest;
    }) => {
      const response = await api.patch<unknown>(
        `/maintenance/${maintenanceId}`,
        data,
      );
      return extractResponseData<MaintenanceTask>(response, "maintenance");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["maintenances"] });
      queryClient.invalidateQueries({ queryKey: ["maintenance"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["supervisor-dashboard"] });
    },
  });
}
