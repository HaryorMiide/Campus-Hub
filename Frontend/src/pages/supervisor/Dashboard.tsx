import React from "react";
import { useSupervisorDashboard } from "@/hooks/useDashboard";
import { RoleDashboardView } from "@/components/dashboard/RoleDashboardView";

export default function SupervisorDashboard() {
  const { data, isLoading, error } = useSupervisorDashboard();

  return (
    <RoleDashboardView
      title="Dashboard"
      subtitle="Supervisor overview"
      incidentsHref="/supervisor/incidents"
      data={data}
      isLoading={isLoading}
      error={error instanceof Error ? error : null}
    />
  );
}
