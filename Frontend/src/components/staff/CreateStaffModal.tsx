import React, { useEffect, useMemo, useState } from "react";
import {
  UserPlus,
  Mail,
  User,
  Briefcase,
  ShieldCheck,
  Copy,
  CheckCircle2,
  Link as LinkIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { api } from "@/lib/api";
import { toast } from "sonner";

interface Department {
  id: string;
  name: string;
  isActive?: boolean;
}

export interface CreatedStaffMember {
  id: string;
  fullName: string;
  email: string;
  role: "ADMIN" | "SUPERVISOR" | "TECHNICIAN";
  departmentId?: string | null;
  departmentName: string;
  isActive?: boolean;
  mustSetPassword?: boolean;
  createdAt: string;
}

interface CreateStaffApiResult {
  user: {
    id: string;
    fullName: string;
    email: string;
    role: "ADMIN" | "SUPERVISOR" | "TECHNICIAN";
    departmentId?: string | null;
    departmentName?: string | null;
    isActive?: boolean;
    mustSetPassword?: boolean;
    createdAt: string;
  };
  temporaryAccessCode?: string;
  accessCodeExpiresAt: string;
  onboardingLink?: string;
}

interface CreateStaffModalProps {
  onStaffCreated?: (staff: CreatedStaffMember) => void;
  children?: React.ReactNode;
}

function extractCreateStaffPayload(payload: any): CreateStaffApiResult {
  const data = payload?.data ?? payload;

  const user = data?.user;
  const temporaryAccessCode = data?.temporaryAccessCode;
  const accessCodeExpiresAt = data?.accessCodeExpiresAt;
  const onboardingLink = data?.onboardingLink;

  if (!user || !accessCodeExpiresAt) {
    throw new Error("Invalid create staff response from server");
  }

  return {
    user,
    temporaryAccessCode,
    accessCodeExpiresAt,
    onboardingLink,
  };
}

function extractDepartments(payload: any): Department[] {
  const data = payload?.data ?? payload;
  return data?.departments ?? [];
}

export function CreateStaffModal({
  onStaffCreated,
  children,
}: CreateStaffModalProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentError, setDepartmentError] = useState<string | null>(null);

  const [createdResult, setCreatedResult] = useState<{
    fullName: string;
    email: string;
    role: string;
    departmentName: string;
    temporaryAccessCode?: string;
    accessCodeExpiresAt: string;
    onboardingLink?: string;
  } | null>(null);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    departmentId: "",
    role: "SUPERVISOR" as "ADMIN" | "SUPERVISOR" | "TECHNICIAN",
  });

  useEffect(() => {
    if (!open) return;

    const fetchDepartments = async () => {
      try {
        setIsLoadingDepartments(true);
        setDepartmentError(null);

        const payload = await api.get<any>("/admin/departments");
        const departmentList = extractDepartments(payload);

        setDepartments(
          departmentList.filter((dept) => dept.isActive !== false),
        );
      } catch (error: any) {
        setDepartmentError(error?.message || "Failed to load departments");
      } finally {
        setIsLoadingDepartments(false);
      }
    };

    fetchDepartments();
  }, [open]);

  const requiresDepartment = formData.role !== "ADMIN";

  const selectedDepartment = useMemo(() => {
    return (
      departments.find((dept) => dept.id === formData.departmentId) || null
    );
  }, [departments, formData.departmentId]);

  const resetForm = () => {
    setFormData({
      fullName: "",
      email: "",
      departmentId: "",
      role: "SUPERVISOR",
    });
    setCreatedResult(null);
    setDepartmentError(null);
  };

  const handleOpenChange = (value: boolean) => {
    setOpen(value);

    if (!value) {
      resetForm();
    }
  };

  const handleCopyAccessCode = async () => {
    if (!createdResult?.temporaryAccessCode) return;

    try {
      await navigator.clipboard.writeText(createdResult.temporaryAccessCode);
      toast.success("Access code copied");
    } catch {
      toast.error("Failed to copy access code");
    }
  };

  const handleCopyOnboardingLink = async () => {
    if (!createdResult?.onboardingLink) return;

    try {
      await navigator.clipboard.writeText(createdResult.onboardingLink);
      toast.success("Onboarding link copied");
    } catch {
      toast.error("Failed to copy onboarding link");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (requiresDepartment && !selectedDepartment) {
      toast.error("Please select a department");
      return;
    }

    try {
      setIsSubmitting(true);

      const payload = await api.post<any>("/admin/staff", {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        role: formData.role,
        departmentId: requiresDepartment ? formData.departmentId : "",
      });

      const result = extractCreateStaffPayload(payload);

      const createdStaff: CreatedStaffMember = {
        id: result.user.id,
        fullName: result.user.fullName,
        email: result.user.email,
        role: result.user.role,
        departmentId: result.user.departmentId ?? null,
        departmentName:
          result.user.departmentName ??
          (requiresDepartment
            ? selectedDepartment?.name || "No department"
            : "No department"),
        isActive: result.user.isActive,
        mustSetPassword: result.user.mustSetPassword,
        createdAt: result.user.createdAt,
      };

      onStaffCreated?.(createdStaff);

      setCreatedResult({
        fullName: result.user.fullName,
        email: result.user.email,
        role: result.user.role,
        departmentName:
          result.user.departmentName ??
          (requiresDepartment
            ? selectedDepartment?.name || "No department"
            : "No department"),
        temporaryAccessCode: result.temporaryAccessCode,
        accessCodeExpiresAt: result.accessCodeExpiresAt,
        onboardingLink: result.onboardingLink,
      });

      toast.success("Staff account created successfully");
    } catch (error: any) {
      toast.error("Failed to create staff account", {
        description: error?.message || "Something went wrong",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {children || (
          <Button className="gap-2">
            <UserPlus className="h-4 w-4" />
            Create Staff Account
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        {!createdResult ? (
          <>
            <DialogHeader>
              <DialogTitle>Create Staff Account</DialogTitle>
              <DialogDescription>
                Add a new staff member to the system.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="fullName"
                    placeholder="John Smith"
                    value={formData.fullName}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        fullName: e.target.value,
                      }))
                    }
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="staff@usw.ac.uk"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <div className="relative">
                  <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
                  <Select
                    value={formData.role}
                    onValueChange={(
                      value: "ADMIN" | "SUPERVISOR" | "TECHNICIAN",
                    ) =>
                      setFormData((prev) => ({
                        ...prev,
                        role: value,
                        departmentId:
                          value === "ADMIN" ? "" : prev.departmentId,
                      }))
                    }
                  >
                    <SelectTrigger className="pl-10">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ADMIN">Administrator</SelectItem>
                      <SelectItem value="SUPERVISOR">Supervisor</SelectItem>
                      <SelectItem value="TECHNICIAN">Technician</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {requiresDepartment && (
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
                    <Select
                      value={formData.departmentId}
                      onValueChange={(value) =>
                        setFormData((prev) => ({
                          ...prev,
                          departmentId: value,
                        }))
                      }
                      disabled={isLoadingDepartments}
                    >
                      <SelectTrigger className="pl-10">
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

                  {departmentError && (
                    <p className="text-sm text-red-600">{departmentError}</p>
                  )}
                </div>
              )}

              <DialogFooter className="pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    !formData.fullName.trim() ||
                    !formData.email.trim() ||
                    !formData.role ||
                    (requiresDepartment && !formData.departmentId)
                  }
                >
                  {isSubmitting ? "Creating..." : "Create Staff Account"}
                </Button>
              </DialogFooter>
            </form>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Staff account created</DialogTitle>
              <DialogDescription>
                {createdResult.temporaryAccessCode
                  ? "Save these onboarding details and share them with the staff member."
                  : "The onboarding email has been sent to the staff member."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
                <p className="text-sm">
                  <span className="font-medium">Name:</span>{" "}
                  {createdResult.fullName}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Email:</span>{" "}
                  {createdResult.email}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Role:</span>{" "}
                  {createdResult.role}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Department:</span>{" "}
                  {createdResult.departmentName}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Access code expires:</span>{" "}
                  {new Date(createdResult.accessCodeExpiresAt).toLocaleString()}
                </p>
              </div>

              {createdResult.temporaryAccessCode && (
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
                  <p className="text-sm text-muted-foreground mb-2">
                    Temporary Access Code
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xl font-bold tracking-wider text-foreground">
                      {createdResult.temporaryAccessCode}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={handleCopyAccessCode}
                    >
                      <Copy className="h-4 w-4" />
                      Copy
                    </Button>
                  </div>
                </div>
              )}

              {createdResult.onboardingLink && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                  <p className="text-sm text-blue-800 font-medium mb-2">
                    Onboarding Link
                  </p>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs text-blue-700 break-all">
                      {createdResult.onboardingLink}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2 shrink-0"
                      onClick={handleCopyOnboardingLink}
                    >
                      <LinkIcon className="h-4 w-4" />
                      Copy
                    </Button>
                  </div>
                </div>
              )}

              {!createdResult.temporaryAccessCode &&
                !createdResult.onboardingLink && (
                  <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-green-800">
                          Onboarding email sent
                        </p>
                        <p className="text-sm text-green-700 mt-1">
                          The staff member should check their email for the
                          access code and setup steps.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
            </div>

            <DialogFooter className="pt-4">
              <Button onClick={() => handleOpenChange(false)}>Done</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
