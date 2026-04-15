import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface Department {
  id: string;
  name: string;
  notificationEmail?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export function useDepartments() {
  return useQuery<Department[]>({
    queryKey: ["departments"],
    queryFn: async () => {
      const response = await api.get<any>("/admin/departments");
      return response?.data?.departments ?? [];
    },
  });
}
