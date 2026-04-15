import React, { useEffect, useState } from "react";
import { Loader2, Wrench } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { useTechnicians } from "@/hooks/useIncidents";
import { useConvertIncidentToMaintenance } from "@/hooks/useMaintenance";
import type { Incident, MaintenancePriority } from "@/types";

interface ConvertIncidentToMaintenanceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  incident: Incident | null;
}

const MAINTENANCE_TYPES = [
  "ELECTRICAL",
  "PLUMBING",
  "HVAC",
  "STRUCTURAL",
  "SAFETY",
  "GENERAL",
];

export function ConvertIncidentToMaintenanceModal({
  open,
  onOpenChange,
  incident,
}: ConvertIncidentToMaintenanceModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("");
  const [priority, setPriority] = useState<MaintenancePriority>("MEDIUM");
  const [assignedToId, setAssignedToId] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");

  const routedDepartmentId = incident?.routedDepartment?.id ?? undefined;

  const { data: technicians = [], isLoading: techniciansLoading } =
    useTechnicians(routedDepartmentId);

  const { mutateAsync, isPending } = useConvertIncidentToMaintenance();

  useEffect(() => {
    if (!incident || !open) return;

    setTitle(incident.title ?? "");
    setDescription(incident.description ?? "");
    setType("");
    setPriority("MEDIUM");
    setAssignedToId("");
    setScheduledDate("");
  }, [incident, open]);

  const handleSubmit = async () => {
    if (!incident) return;

    try {
      await mutateAsync({
        incidentId: incident.id,
        data: {
          title: title.trim() || undefined,
          description: description.trim() || undefined,
          type: type || undefined,
          priority,
          buildingId: incident.building?.id,
          locationDetail: incident.locationDetail || undefined,
          assignedToId: assignedToId || undefined,
          scheduledDate: scheduledDate || undefined,
          status: "SCHEDULED",
          progress: 0,
        },
      });

      toast.success("Incident converted to maintenance successfully");
      onOpenChange(false);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to convert incident to maintenance";
      toast.error(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Convert to Maintenance</DialogTitle>
          <DialogDescription>
            Create a maintenance task from this incident.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-primary/10 p-2">
                <Wrench className="h-4 w-4 text-primary" />
              </div>
              <div className="space-y-1 text-sm">
                <p className="font-medium text-foreground">
                  {incident?.title ?? "Incident"}
                </p>
                <p className="text-muted-foreground">
                  {incident?.building?.name ?? "Unknown building"} •{" "}
                  {incident?.locationDetail ?? "No location"}
                </p>
                <p className="text-muted-foreground">
                  Department: {incident?.routedDepartment?.name ?? "Not routed"}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Task Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter maintenance task title"
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the maintenance work required"
              className="min-h-[110px] resize-none"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {MAINTENANCE_TYPES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Priority</Label>
              <Select
                value={priority}
                onValueChange={(value) =>
                  setPriority(value as MaintenancePriority)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">Low</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                  <SelectItem value="URGENT">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Assignee</Label>
              <Select
                value={assignedToId}
                onValueChange={setAssignedToId}
                disabled={!routedDepartmentId || techniciansLoading}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      !routedDepartmentId
                        ? "No routed department"
                        : techniciansLoading
                          ? "Loading staff..."
                          : "Assign to staff"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {technicians.length > 0 ? (
                    technicians.map((staff) => (
                      <SelectItem key={staff.id} value={staff.id}>
                        {staff.fullName}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="__none" disabled>
                      No available staff
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Scheduled Date</Label>
              <Input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
              />
            </div>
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
          <Button
            onClick={handleSubmit}
            disabled={isPending || !incident || !priority}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Converting...
              </>
            ) : (
              "Convert to Maintenance"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
