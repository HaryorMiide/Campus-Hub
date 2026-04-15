import React from "react";
import { useAdminDashboard } from "@/hooks/useDashboard";
import { RoleDashboardView } from "@/components/dashboard/RoleDashboardView";

export default function AdminDashboard() {
  const { data, isLoading, error } = useAdminDashboard();

  return (
    <RoleDashboardView
      title="Dashboard"
      subtitle="System-wide overview"
      incidentsHref="/admin/incidents"
      data={data}
      isLoading={isLoading}
      error={error instanceof Error ? error : null}
    />
  );
}
