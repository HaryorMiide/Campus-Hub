import React from "react";
import { useMaintenances, useUpdateMaintenance } from "@/hooks/useMaintenance";
import { MaintenanceManagementView } from "@/components/maintenance/MaintenanceManagementView";
import type { MaintenanceStatus } from "@/types";

export default function SupervisorMaintenance() {
  const { data: maintenances = [], isLoading, refetch } = useMaintenances();
  const { mutateAsync: updateMaintenance } = useUpdateMaintenance();

  const handleUpdate = async (
    maintenanceId: string,
    data: { status: MaintenanceStatus; progress: number },
  ) => {
    await updateMaintenance({
      maintenanceId,
      data,
    });
  };

  return (
    <MaintenanceManagementView
      title="Maintenance Requests"
      subtitle="Supervisor maintenance workspace"
      canCreate={true}
      maintenances={maintenances}
      isLoading={isLoading}
      detailBasePath="/supervisor/maintenance"
      onCreated={() => refetch()}
      onUpdate={handleUpdate}
    />
  );
}
