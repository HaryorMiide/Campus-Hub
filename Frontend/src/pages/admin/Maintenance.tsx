import React from "react";
import { useMaintenances, useUpdateMaintenance } from "@/hooks/useMaintenance";
import { MaintenanceManagementView } from "@/components/maintenance/MaintenanceManagementView";
import type { MaintenanceStatus } from "@/types";

export default function AdminMaintenance() {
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
      subtitle="Track and manage all maintenance tasks"
      canCreate={true}
      maintenances={maintenances}
      isLoading={isLoading}
      detailBasePath="/admin/maintenance"
      onCreated={() => refetch()}
      onUpdate={handleUpdate}
    />
  );
}
