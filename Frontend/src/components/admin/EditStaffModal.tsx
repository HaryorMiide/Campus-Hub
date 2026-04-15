import React, { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { api } from "@/lib/api";
import { toast } from "sonner";
import type { CreatedStaffMember } from "@/components/staff/CreateStaffModal";

interface Department {
  id: string;
  name: string;
  isActive?: boolean;
}

interface EditStaffModalProps {
  staff: CreatedStaffMember | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updated: CreatedStaffMember) => void;
  totalAdmins: number;
}

function extractDepartments(payload: any): Department[] {
  return payload?.data?.departments ?? payload?.departments ?? [];
}

function extractUpdatedUser(payload: any) {
  return payload?.data?.user ?? payload?.user ?? null;
}

export function EditStaffModal({
  staff,
  open,
  onOpenChange,
  onSave,
  totalAdmins,
}: EditStaffModalProps) {
  const [role, setRole] = useState<"ADMIN" | "SUPERVISOR" | "TECHNICIAN">(
    "TECHNICIAN",
  );
  const [departmentId, setDepartmentId] = useState("");
  const [active, setActive] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (staff) {
      setRole(staff.role);
      setDepartmentId(staff.departmentId ?? "");
      setActive(staff.isActive !== false);
    }
  }, [staff]);

  useEffect(() => {
    if (!open) return;

    const fetchDepartments = async () => {
      try {
        setIsLoadingDepartments(true);
        const payload = await api.get<any>("/admin/departments");
        const departmentList = extractDepartments(payload);
        setDepartments(departmentList.filter((d) => d.isActive !== false));
      } catch (error: any) {
        toast.error("Failed to load departments", {
          description: error?.message || "Something went wrong",
        });
      } finally {
        setIsLoadingDepartments(false);
      }
    };

    fetchDepartments();
  }, [open]);

  const selectedDepartment = useMemo(() => {
    return departments.find((d) => d.id === departmentId) || null;
  }, [departments, departmentId]);

  const handleSave = async () => {
    if (!staff) return;

    if (staff.role === "ADMIN" && role !== "ADMIN" && totalAdmins <= 1) {
      toast.error("Cannot demote the last admin");
      return;
    }

    if (!departmentId && role !== "ADMIN") {
      toast.error("Please select a department");
      return;
    }

    try {
      setIsSaving(true);

      let updatedUser: any = null;

      const roleChanged = role !== staff.role;
      const departmentChanged = (staff.departmentId ?? "") !== departmentId;

      if (roleChanged || departmentChanged) {
        const updatePayload = await api.patch<any>(`/admin/staff/${staff.id}`, {
          role,
          departmentId: role === "ADMIN" ? "" : departmentId,
        });

        updatedUser = extractUpdatedUser(updatePayload);
      }

      if (active !== (staff.isActive !== false)) {
        const togglePayload = await api.patch<any>(
          `/admin/staff/${staff.id}/toggle-active`,
        );
        updatedUser = extractUpdatedUser(togglePayload) ?? updatedUser;
      }

      const finalUser = updatedUser ?? {
        ...staff,
        role,
        departmentId: role === "ADMIN" ? null : departmentId || null,
        departmentName:
          role === "ADMIN"
            ? "No department"
            : selectedDepartment?.name || "No department",
        isActive: active,
      };

      const normalized: CreatedStaffMember = {
        id: finalUser.id,
        fullName: finalUser.fullName,
        email: finalUser.email,
        role: finalUser.role,
        departmentId: finalUser.departmentId ?? null,
        departmentName: finalUser.departmentName ?? "No department",
        isActive: finalUser.isActive ?? true,
        mustSetPassword: finalUser.mustSetPassword ?? false,
        createdAt: finalUser.createdAt,
      };

      onSave(normalized);
      toast.success("Staff member updated");
      onOpenChange(false);
    } catch (error: any) {
      toast.error("Failed to update staff", {
        description: error?.message || "Something went wrong",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!staff) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Staff: {staff.fullName}</DialogTitle>
          <DialogDescription>
            Update role, department, or active status.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Role</Label>
            <Select
              value={role}
              onValueChange={(value) =>
                setRole(value as "ADMIN" | "SUPERVISOR" | "TECHNICIAN")
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ADMIN">Administrator</SelectItem>
                <SelectItem value="SUPERVISOR">Supervisor</SelectItem>
                <SelectItem value="TECHNICIAN">Technician</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {role !== "ADMIN" && (
            <div className="space-y-2">
              <Label>Department</Label>
              <Select
                value={departmentId}
                onValueChange={setDepartmentId}
                disabled={isLoadingDepartments}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      isLoadingDepartments
                        ? "Loading departments..."
                        : "Select department"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((department) => (
                    <SelectItem key={department.id} value={department.id}>
                      {department.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex items-center justify-between">
            <Label>Active</Label>
            <Switch checked={active} onCheckedChange={setActive} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
