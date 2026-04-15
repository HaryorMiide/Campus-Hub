import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type {
  Incident,
  IncidentWithHistory,
  Category,
  Building,
  UpdateStatusRequest,
  DuplicateCheckResult,
  CreateIncidentResponse,
  CreateIncidentRequest,
  TechnicianOption,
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

export interface AdminAnalyticsData {
  summary: {
    totalIncidents: number;
    resolvedThisMonth: number;
    avgResolutionTimeHours: number;
  };
  monthlyTrends: Array<{
    month: string;
    count: number;
  }>;
  incidentsByCategory: Array<{
    name: string;
    count: number;
  }>;
  resolutionTimeTrend: Array<{
    month: string;
    avgHours: number;
  }>;
  incidentsByLocation: Array<{
    name: string;
    count: number;
  }>;
  statusDistribution: Array<{
    status: string;
    count: number;
  }>;
}

export interface AppNotification {
  id: string;
  message: string;
  type?: "info" | "success" | "warning" | "error";
  createdAt?: string;
  timestamp?: string;
  read: boolean;
  incidentId?: string | null;
}

export function useNotifications() {
  return useQuery<AppNotification[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      const response = await api.get<unknown>("/notifications");
      return extractResponseData<AppNotification[]>(response, "notifications");
    },
    staleTime: 5 * 1000,
    refetchInterval: 10 * 1000,
  });
}

export function useUnreadNotificationsCount() {
  return useQuery<number>({
    queryKey: ["notifications", "unread-count"],
    queryFn: async () => {
      const response = await api.get<unknown>("/notifications/unread-count");
      return extractResponseData<number>(response, "unreadCount");
    },
    staleTime: 5 * 1000,
    refetchInterval: 10 * 1000,
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await api.patch<unknown>("/notifications/read-all");
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread-count"],
      });
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      const response = await api.patch<unknown>(
        `/notifications/${notificationId}/read`,
      );
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread-count"],
      });
    },
  });
}

export function useMyIncidents() {
  return useQuery<Incident[]>({
    queryKey: ["my-incidents"],
    queryFn: async () => {
      const response = await api.get<unknown>("/incidents/my");
      return extractResponseData<Incident[]>(response, "incidents");
    },
  });
}

export function useIncidents() {
  return useMyIncidents();
}

export function useAdminIncidents() {
  return useQuery<Incident[]>({
    queryKey: ["admin-incidents"],
    queryFn: async () => {
      const response = await api.get<unknown>("/incidents/admin/all");
      return extractResponseData<Incident[]>(response, "incidents");
    },
  });
}

export function useSupervisorIncidents() {
  return useQuery<Incident[]>({
    queryKey: ["supervisor-incidents"],
    queryFn: async () => {
      const response = await api.get<unknown>("/incidents/staff/supervisor");
      return extractResponseData<Incident[]>(response, "incidents");
    },
  });
}

export function useTechnicianIncidents() {
  return useQuery<Incident[]>({
    queryKey: ["technician-incidents"],
    queryFn: async () => {
      const response = await api.get<unknown>("/incidents/staff/technician");
      return extractResponseData<Incident[]>(response, "incidents");
    },
  });
}

export function useIncident(id: string, enabled = true) {
  return useQuery<IncidentWithHistory>({
    queryKey: ["incident", id],
    queryFn: async () => {
      const response = await api.get<unknown>(`/incidents/${id}`);
      return extractResponseData<IncidentWithHistory>(response, "incident");
    },
    enabled: !!id && enabled,
  });
}

export function useAdminIncident(id: string, enabled = true) {
  return useQuery<IncidentWithHistory>({
    queryKey: ["admin-incident", id],
    queryFn: async () => {
      const response = await api.get<unknown>(`/incidents/admin/${id}`);
      return extractResponseData<IncidentWithHistory>(response, "incident");
    },
    enabled: !!id && enabled,
  });
}

export function useStaffIncident(id: string, enabled = true) {
  return useQuery<IncidentWithHistory>({
    queryKey: ["staff-incident", id],
    queryFn: async () => {
      const response = await api.get<unknown>(`/incidents/staff/${id}`);
      return extractResponseData<IncidentWithHistory>(response, "incident");
    },
    enabled: !!id && enabled,
  });
}

export function useCategories() {
  return useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await api.get<unknown>("/categories");
      return extractResponseData<Category[]>(response, "categories");
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useBuildings() {
  return useQuery<Building[]>({
    queryKey: ["buildings"],
    queryFn: async () => {
      const response = await api.get<unknown>("/buildings");
      return extractResponseData<Building[]>(response, "buildings");
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useTechnicians(departmentId?: string) {
  return useQuery<TechnicianOption[]>({
    queryKey: ["technicians", departmentId ?? "all"],
    queryFn: async () => {
      const response = await api.get<unknown>("/admin/staff/technicians", {
        departmentId,
      });
      return extractResponseData<TechnicianOption[]>(response, "technicians");
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function useCheckIncidentDuplicates() {
  return useMutation({
    mutationFn: async (data: Omit<CreateIncidentRequest, "media">) => {
      const response = await api.post<unknown>(
        "/incidents/check-duplicates",
        data,
      );

      return {
        duplicateWarning: extractResponseData<boolean>(
          response,
          "duplicateWarning",
        ),
        possibleDuplicates: extractResponseData<Incident[]>(
          response,
          "possibleDuplicates",
        ),
      } satisfies DuplicateCheckResult;
    },
  });
}

export function useCreateIncident() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await api.uploadMultipart<unknown>(
        "/incidents",
        formData,
      );

      const responseRecord = response as Record<string, unknown> | undefined;
      const responseData =
        responseRecord?.data && typeof responseRecord.data === "object"
          ? (responseRecord.data as Record<string, unknown>)
          : undefined;

      return {
        incident: extractResponseData<IncidentWithHistory>(
          response,
          "incident",
        ),
        duplicateWarning:
          (responseData?.duplicateWarning as boolean | undefined) ??
          (responseRecord?.duplicateWarning as boolean | undefined) ??
          false,
        possibleDuplicates:
          (responseData?.possibleDuplicates as Incident[] | undefined) ??
          (responseRecord?.possibleDuplicates as Incident[] | undefined) ??
          [],
      } satisfies CreateIncidentResponse;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-incidents"] });
      queryClient.invalidateQueries({ queryKey: ["admin-incidents"] });
      queryClient.invalidateQueries({ queryKey: ["supervisor-incidents"] });
      queryClient.invalidateQueries({ queryKey: ["technician-incidents"] });
      queryClient.invalidateQueries({ queryKey: ["incident"] });
      queryClient.invalidateQueries({ queryKey: ["admin-incident"] });
      queryClient.invalidateQueries({ queryKey: ["staff-incident"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread-count"],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["supervisor-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["technician-dashboard"] });
    },
  });
}

export function useAssignIncident() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      incidentId,
      data,
    }: {
      incidentId: string;
      data: { assignedToId: string };
    }) => {
      const response = await api.patch<unknown>(
        `/incidents/admin/${incidentId}/assign`,
        data,
      );

      return extractResponseData<IncidentWithHistory>(response, "incident");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-incidents"] });
      queryClient.invalidateQueries({ queryKey: ["admin-incident"] });
      queryClient.invalidateQueries({ queryKey: ["staff-incident"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread-count"],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
  });
}

export function useSupervisorAssignIncident() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      incidentId,
      data,
    }: {
      incidentId: string;
      data: { assignedToId: string };
    }) => {
      const response = await api.patch<unknown>(
        `/incidents/staff/${incidentId}/assign`,
        data,
      );

      return extractResponseData<IncidentWithHistory>(response, "incident");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supervisor-incidents"] });
      queryClient.invalidateQueries({ queryKey: ["staff-incident"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread-count"],
      });
      queryClient.invalidateQueries({ queryKey: ["supervisor-dashboard"] });
    },
  });
}

export function useAssignToMe() {
  return useAssignIncident();
}

export function useAdminUpdateIncidentStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      incidentId,
      data,
    }: {
      incidentId: string;
      data: UpdateStatusRequest;
    }) => {
      const response = await api.patch<unknown>(
        `/incidents/admin/${incidentId}/status`,
        data,
      );

      return extractResponseData<IncidentWithHistory>(response, "incident");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-incidents"] });
      queryClient.invalidateQueries({ queryKey: ["admin-incident"] });
      queryClient.invalidateQueries({ queryKey: ["staff-incident"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread-count"],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
  });
}

export function useStaffUpdateIncidentStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      incidentId,
      data,
    }: {
      incidentId: string;
      data: UpdateStatusRequest;
    }) => {
      const response = await api.patch<unknown>(
        `/incidents/staff/${incidentId}/status`,
        data,
      );

      return extractResponseData<IncidentWithHistory>(response, "incident");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supervisor-incidents"] });
      queryClient.invalidateQueries({ queryKey: ["technician-incidents"] });
      queryClient.invalidateQueries({ queryKey: ["staff-incident"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unread-count"],
      });
      queryClient.invalidateQueries({ queryKey: ["supervisor-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["technician-dashboard"] });
    },
  });
}

export function useUpdateStatus() {
  return useAdminUpdateIncidentStatus();
}

export function useAnalytics() {
  return useQuery<AdminAnalyticsData>({
    queryKey: ["admin-analytics"],
    queryFn: async () => {
      const response = await api.get<unknown>("/admin/analytics");
      return extractResponseData<AdminAnalyticsData>(response);
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function useAdminBuildings() {
  return useQuery<Building[]>({
    queryKey: ["admin-buildings"],
    queryFn: async () => {
      const response = await api.get<unknown>("/buildings", {
        includeInactive: "true",
      });
      return extractResponseData<Building[]>(response, "buildings");
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function useCreateBuilding() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      name: string;
      code: string;
      description?: string;
    }) => {
      const response = await api.post<unknown>("/buildings", data);
      return extractResponseData<Building>(response, "building");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["buildings"] });
      queryClient.invalidateQueries({ queryKey: ["admin-buildings"] });
    },
  });
}

export function useUpdateBuilding() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      buildingId,
      data,
    }: {
      buildingId: string;
      data: {
        name: string;
        code: string;
        description?: string;
      };
    }) => {
      const response = await api.patch<unknown>(
        `/buildings/${buildingId}`,
        data,
      );
      return extractResponseData<Building>(response, "building");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["buildings"] });
      queryClient.invalidateQueries({ queryKey: ["admin-buildings"] });
    },
  });
}

export function useToggleBuildingActive() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (buildingId: string) => {
      const response = await api.patch<unknown>(
        `/buildings/${buildingId}/toggle-active`,
      );
      return extractResponseData<Building>(response, "building");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["buildings"] });
      queryClient.invalidateQueries({ queryKey: ["admin-buildings"] });
    },
  });
}

export interface HotspotSummary {
  totalBuildings: number;
  totalIncidents: number;
  totalMaintenanceTasks: number;
}

export interface HotspotItem {
  buildingId: string;
  buildingName: string;
  buildingCode?: string | null;
  description?: string | null;
  incidentCount: number;
  maintenanceCount: number;
  createdAt?: string;
}

export interface HotspotBuildingDetail {
  id: string;
  name: string;
  code?: string | null;
  description?: string | null;
}

export interface HotspotIncidentItem {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  createdAt: string;
  updatedAt?: string;
  category?: {
    id?: string;
    name?: string;
  } | null;
  routedDepartment?: {
    id?: string;
    name?: string;
  } | null;
  reportedBy?: {
    id?: string;
    name?: string;
    fullName?: string;
    email?: string;
  } | null;
  assignedTo?: {
    id?: string;
    name?: string;
    fullName?: string;
    email?: string;
  } | null;
}

export interface HotspotMaintenanceItem {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  progress: number;
  createdAt: string;
  updatedAt?: string;
  scheduledDate?: string | null;
  department?: {
    id?: string;
    name?: string;
  } | null;
  assignedTo?: {
    id?: string;
    name?: string;
    fullName?: string;
    email?: string;
  } | null;
  linkedIncident?: {
    id: string;
    title?: string;
  } | null;
}

export interface SupervisorHotspotsResponse {
  summary: HotspotSummary;
  hotspots: HotspotItem[];
}

export interface SupervisorHotspotDetailResponse {
  building: HotspotBuildingDetail;
  incidents: HotspotIncidentItem[];
  maintenanceTasks: HotspotMaintenanceItem[];
}

export function useSupervisorHotspots() {
  return useQuery<SupervisorHotspotsResponse>({
    queryKey: ["supervisor-hotspots"],
    queryFn: async () => {
      const response = await api.get<unknown>("/supervisor/hotspots");
      return extractResponseData<SupervisorHotspotsResponse>(response);
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function useSupervisorHotspotDetail(buildingId?: string) {
  return useQuery<SupervisorHotspotDetailResponse>({
    queryKey: ["supervisor-hotspot-detail", buildingId],
    queryFn: async () => {
      const response = await api.get<unknown>(
        `/supervisor/hotspots/${buildingId}`,
      );
      return extractResponseData<SupervisorHotspotDetailResponse>(response);
    },
    enabled: !!buildingId,
    staleTime: 2 * 60 * 1000,
  });
}

export function useSupervisorBuildings() {
  return useQuery<Building[]>({
    queryKey: ["supervisor-buildings"],
    queryFn: async () => {
      const response = await api.get<unknown>("/supervisor/buildings");
      return extractResponseData<Building[]>(response, "buildings");
    },
    staleTime: 2 * 60 * 1000,
  });
}
