import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAssignIncident,
  useSupervisorAssignIncident,
  useTechnicians,
} from "@/hooks/useIncidents";

interface AssignIncidentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  incidentId: string;
  incidentTitle: string;
  routedDepartmentId?: string | null;
  routedDepartmentName?: string | null;
  currentAssigneeId?: string | null;
  currentAssigneeName?: string | null;
  mode?: "admin" | "supervisor";
}

export function AssignIncidentModal({
  open,
  onOpenChange,
  incidentId,
  incidentTitle,
  routedDepartmentId,
  routedDepartmentName,
  currentAssigneeId,
  currentAssigneeName,
  mode = "admin",
}: AssignIncidentModalProps) {
  const [selectedAssignee, setSelectedAssignee] = useState("");

  const { data: technicians = [], isLoading: techniciansLoading } =
    useTechnicians(routedDepartmentId ?? undefined);

  const { mutateAsync: assignAsAdmin, isPending: isAssigningAsAdmin } =
    useAssignIncident();

  const {
    mutateAsync: assignAsSupervisor,
    isPending: isAssigningAsSupervisor,
  } = useSupervisorAssignIncident();

  const isPending =
    mode === "admin" ? isAssigningAsAdmin : isAssigningAsSupervisor;

  useEffect(() => {
    setSelectedAssignee(currentAssigneeId ?? "");
  }, [currentAssigneeId, open]);

  const availableTechnicians = useMemo(() => {
    return technicians;
  }, [technicians]);

  const handleAssign = async () => {
    if (!selectedAssignee) {
      toast.error("Please select a technician");
      return;
    }

    try {
      if (mode === "admin") {
        await assignAsAdmin({
          incidentId,
          data: {
            assignedToId: selectedAssignee,
          },
        });
      } else {
        await assignAsSupervisor({
          incidentId,
          data: {
            assignedToId: selectedAssignee,
          },
        });
      }

      const selectedTech = availableTechnicians.find(
        (tech) => tech.id === selectedAssignee,
      );

      toast.success(
        selectedTech
          ? `Incident assigned to ${selectedTech.fullName}`
          : "Incident assigned successfully",
      );

      onOpenChange(false);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to assign incident";
      toast.error(message);
    }
  };

  const noTechnicians =
    !techniciansLoading && availableTechnicians.length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {currentAssigneeId ? "Reassign Incident" : "Assign Incident"}
          </DialogTitle>
          <DialogDescription>
            Assign "{incidentTitle}" to a technician.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Routed Department</Label>
            <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
              {routedDepartmentName || "No department routed yet"}
            </div>
          </div>

          {currentAssigneeName && (
            <div className="space-y-2">
              <Label>Current Assignee</Label>
              <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
                {currentAssigneeName}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Assign to Technician</Label>
            <Select
              value={selectedAssignee}
              onValueChange={setSelectedAssignee}
              disabled={techniciansLoading || noTechnicians || isPending}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    techniciansLoading
                      ? "Loading technicians..."
                      : "Select technician"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {noTechnicians ? (
                  <SelectItem value="__no_technicians" disabled>
                    No active technicians available
                  </SelectItem>
                ) : (
                  availableTechnicians.map((technician) => (
                    <SelectItem key={technician.id} value={technician.id}>
                      {technician.fullName}
                      {technician.departmentName
                        ? ` • ${technician.departmentName}`
                        : ""}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button onClick={handleAssign} disabled={isPending || noTechnicians}>
            {isPending
              ? currentAssigneeId
                ? "Reassigning..."
                : "Assigning..."
              : currentAssigneeId
                ? "Reassign"
                : "Assign"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
