import React, { useEffect, useMemo, useState } from "react";
import { Plus, Loader2 } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateMaintenance } from "@/hooks/useMaintenance";
import { useDepartments } from "@/hooks/useDepartments";
import { useBuildings, useTechnicians } from "@/hooks/useIncidents";
import type { MaintenancePriority } from "@/types";

interface CreateMaintenanceModalProps {
  onMaintenanceCreated?: () => void;
}

const MAINTENANCE_TYPES = [
  "ELECTRICAL",
  "PLUMBING",
  "HVAC",
  "STRUCTURAL",
  "SAFETY",
  "GENERAL",
];

export function CreateMaintenanceModal({
  onMaintenanceCreated,
}: CreateMaintenanceModalProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("");
  const [priority, setPriority] = useState<MaintenancePriority>("MEDIUM");
  const [buildingId, setBuildingId] = useState("");
  const [locationDetail, setLocationDetail] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [assignedToId, setAssignedToId] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");

  const { mutateAsync, isPending } = useCreateMaintenance();
  const { data: departments = [], isLoading: departmentsLoading } =
    useDepartments();
  const { data: buildings = [], isLoading: buildingsLoading } = useBuildings();
  const { data: technicians = [], isLoading: techniciansLoading } =
    useTechnicians(departmentId || undefined);

  const activeDepartments = useMemo(
    () => departments.filter((department) => department.isActive !== false),
    [departments],
  );

  useEffect(() => {
    setAssignedToId("");
  }, [departmentId]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setType("");
    setPriority("MEDIUM");
    setBuildingId("");
    setLocationDetail("");
    setDepartmentId("");
    setAssignedToId("");
    setScheduledDate("");
  };

  const handleSubmit = async () => {
    try {
      await mutateAsync({
        title: title.trim(),
        description: description.trim() || undefined,
        type: type || undefined,
        priority,
        buildingId,
        locationDetail: locationDetail.trim() || undefined,
        departmentId,
        assignedToId: assignedToId || undefined,
        scheduledDate: scheduledDate || undefined,
        status: "SCHEDULED",
        progress: 0,
      });

      toast.success("Maintenance task created successfully");
      setOpen(false);
      resetForm();
      onMaintenanceCreated?.();
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to create maintenance";
      toast.error(message);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) resetForm();
      }}
    >
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Create Maintenance
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Maintenance Task</DialogTitle>
          <DialogDescription>
            Create a new maintenance task manually.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter maintenance title"
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter maintenance description"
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
              <Label>Building</Label>
              <Select value={buildingId} onValueChange={setBuildingId}>
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      buildingsLoading
                        ? "Loading buildings..."
                        : "Select building"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {buildings.map((building) => (
                    <SelectItem key={building.id} value={building.id}>
                      {building.code
                        ? `${building.name} (${building.code})`
                        : building.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Department</Label>
              <Select value={departmentId} onValueChange={setDepartmentId}>
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      departmentsLoading
                        ? "Loading departments..."
                        : "Select department"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {activeDepartments.length > 0 ? (
                    activeDepartments.map((department) => (
                      <SelectItem key={department.id} value={department.id}>
                        {department.name}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="__no_departments" disabled>
                      No active departments
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Location Detail</Label>
            <Input
              value={locationDetail}
              onChange={(e) => setLocationDetail(e.target.value)}
              placeholder="Room, floor, hallway, lab, office, etc."
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Assignee</Label>
              <Select
                value={assignedToId}
                onValueChange={setAssignedToId}
                disabled={!departmentId || techniciansLoading}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      !departmentId
                        ? "Select department first"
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
            onClick={() => setOpen(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              isPending ||
              !title.trim() ||
              !priority ||
              !buildingId ||
              !departmentId
            }
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              "Create Task"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
