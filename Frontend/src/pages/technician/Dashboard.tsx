import React from "react";
import { useTechnicianDashboard } from "@/hooks/useDashboard";
import { RoleDashboardView } from "@/components/dashboard/RoleDashboardView";

export default function TechnicianDashboard() {
  const { data, isLoading, error } = useTechnicianDashboard();

  return (
    <RoleDashboardView
      title="Dashboard"
      subtitle="Your assigned tasks overview"
      incidentsHref="/technician/incidents"
      data={data}
      isLoading={isLoading}
      error={error instanceof Error ? error : null}
    />
  );
}
