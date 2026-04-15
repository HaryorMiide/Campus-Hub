import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import {
  Search,
  Users,
  Mail,
  ShieldCheck,
  Briefcase,
  ArrowUpDown,
  Loader2,
  MoreVertical,
  Pencil,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CreateStaffModal,
  type CreatedStaffMember,
} from "@/components/staff/CreateStaffModal";
import { EditStaffModal } from "@/components/admin/EditStaffModal";
import { useMe } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { toast } from "sonner";

type StaffFromApi = {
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

const getRoleBadgeClass = (role: string) => {
  switch (role) {
    case "ADMIN":
      return "border-primary/20 bg-primary/10 text-primary";
    case "SUPERVISOR":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "TECHNICIAN":
      return "border-green-200 bg-green-50 text-green-700";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
};

function extractStaff(payload: any): StaffFromApi[] {
  return payload?.data?.staff ?? payload?.staff ?? [];
}

function extractResendPayload(payload: any) {
  const data = payload?.data ?? payload;

  return {
    temporaryAccessCode: data?.temporaryAccessCode,
    accessCodeExpiresAt: data?.accessCodeExpiresAt,
    onboardingLink: data?.onboardingLink,
  };
}

export default function AdminStaff() {
  const { data: user } = useMe();
  const isAdmin = user?.role === "ADMIN";

  const [staff, setStaff] = useState<CreatedStaffMember[]>([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] =
    useState<keyof CreatedStaffMember>("fullName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<CreatedStaffMember | null>(
    null,
  );
  const [resendingId, setResendingId] = useState<string | null>(null);

  const fetchStaff = async () => {
    try {
      setIsLoadingStaff(true);

      const payload = await api.get<any>("/admin/staff");
      const staffList = extractStaff(payload);

      const normalized: CreatedStaffMember[] = staffList.map(
        (member: StaffFromApi) => ({
          id: member.id,
          fullName: member.fullName,
          email: member.email,
          role: member.role,
          departmentId: member.departmentId ?? null,
          departmentName: member.departmentName ?? "No department",
          isActive: member.isActive ?? true,
          mustSetPassword: member.mustSetPassword ?? false,
          createdAt: member.createdAt,
        }),
      );

      setStaff(normalized);
    } catch (error: any) {
      toast.error("Failed to load staff", {
        description: error?.message || "Something went wrong",
      });
    } finally {
      setIsLoadingStaff(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchStaff();
    } else {
      setIsLoadingStaff(false);
    }
  }, [isAdmin]);

  const handleStaffCreated = (newStaff: CreatedStaffMember) => {
    setStaff((prev) => {
      const exists = prev.some((item) => item.id === newStaff.id);
      if (exists) return prev;
      return [newStaff, ...prev];
    });
  };

  const handleEditSave = (updated: CreatedStaffMember) => {
    setStaff((prev) =>
      prev.map((member) => (member.id === updated.id ? updated : member)),
    );
  };

  const handleResendOnboarding = async (member: CreatedStaffMember) => {
    try {
      setResendingId(member.id);

      const payload = await api.post<any>(
        `/admin/staff/${member.id}/resend-onboarding`,
      );

      extractResendPayload(payload);

      toast.success("Onboarding resent successfully", {
        description: `A new onboarding email has been sent to ${member.email}`,
      });

      setStaff((prev) =>
        prev.map((item) =>
          item.id === member.id
            ? {
                ...item,
                mustSetPassword: true,
              }
            : item,
        ),
      );
    } catch (error: any) {
      toast.error("Failed to resend onboarding", {
        description: error?.message || "Something went wrong",
      });
    } finally {
      setResendingId(null);
    }
  };

  const totalAdmins = staff.filter((s) => s.role === "ADMIN").length;

  const departments = Array.from(
    new Set(
      staff
        .map((s) => s.departmentName)
        .filter((name) => name && name !== "No department"),
    ),
  );

  const filteredStaff = useMemo(() => {
    return [...staff]
      .filter((member) => {
        return (
          member.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
          member.departmentName
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          member.role.toLowerCase().includes(searchQuery.toLowerCase())
        );
      })
      .sort((a, b) => {
        const direction = sortDirection === "asc" ? 1 : -1;
        const aVal = a[sortField];
        const bVal = b[sortField];

        if (typeof aVal === "string" && typeof bVal === "string") {
          return aVal.localeCompare(bVal) * direction;
        }

        return 0;
      });
  }, [staff, searchQuery, sortField, sortDirection]);

  const handleSort = (field: keyof CreatedStaffMember) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }

    setSortField(field);
    setSortDirection("asc");
  };

  const renderActions = (member: CreatedStaffMember) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon">
          {resendingId === member.id ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MoreVertical className="h-4 w-4" />
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => {
            setEditingStaff(member);
            setEditModalOpen(true);
          }}
        >
          <Pencil className="mr-2 h-4 w-4" />
          Edit Staff
        </DropdownMenuItem>

        {member.mustSetPassword && (
          <DropdownMenuItem onClick={() => handleResendOnboarding(member)}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Resend Onboarding
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">
            Staff Management
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Create and manage staff accounts
          </p>
        </div>

        {isAdmin && <CreateStaffModal onStaffCreated={handleStaffCreated} />}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border-border bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Loaded Staff</p>
                  <p className="text-3xl font-bold text-foreground">
                    {staff.length}
                  </p>
                </div>
                <div className="rounded-xl bg-primary/10 p-3">
                  <Users className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="border-border bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Administrators
                  </p>
                  <p className="text-3xl font-bold text-foreground">
                    {totalAdmins}
                  </p>
                </div>
                <div className="rounded-xl bg-primary/10 p-3">
                  <ShieldCheck className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="border-border bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Departments</p>
                  <p className="text-3xl font-bold text-foreground">
                    {departments.length}
                  </p>
                </div>
                <div className="rounded-xl bg-blue-50 p-3">
                  <Briefcase className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <Card className="border-border bg-card">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by name, email, department, or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-background pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardContent className="p-0">
          <div className="hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-muted-foreground">
                    Staff Member
                  </TableHead>

                  <TableHead className="text-muted-foreground">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 gap-1"
                      onClick={() => handleSort("role")}
                    >
                      Role
                      <ArrowUpDown className="h-3 w-3" />
                    </Button>
                  </TableHead>

                  <TableHead className="text-muted-foreground">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 gap-1"
                      onClick={() => handleSort("departmentName")}
                    >
                      Department
                      <ArrowUpDown className="h-3 w-3" />
                    </Button>
                  </TableHead>

                  <TableHead className="text-muted-foreground">
                    Status
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    Onboarding
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    Joined
                  </TableHead>

                  {isAdmin && (
                    <TableHead className="text-right text-muted-foreground">
                      Actions
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoadingStaff ? (
                  <TableRow>
                    <TableCell
                      colSpan={isAdmin ? 7 : 6}
                      className="py-8 text-center"
                    >
                      <div className="flex items-center justify-center gap-2 text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading staff...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredStaff.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={isAdmin ? 7 : 6}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No staff found yet. Create a staff account to see it here.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStaff.map((member) => (
                    <TableRow
                      key={member.id}
                      className="border-border hover:bg-muted/50"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-primary/10 text-primary">
                              {member.fullName
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>

                          <div className="min-w-0">
                            <p className="font-medium text-foreground">
                              {member.fullName}
                            </p>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Mail className="h-3 w-3" />
                              <span className="truncate">{member.email}</span>
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge className={getRoleBadgeClass(member.role)}>
                          {member.role}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-muted-foreground">
                        {member.departmentName}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            member.isActive !== false
                              ? "border-green-200 bg-green-50 text-green-700"
                              : "bg-muted text-muted-foreground"
                          }
                        >
                          {member.isActive !== false ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            member.mustSetPassword
                              ? "border-amber-200 bg-amber-50 text-amber-700"
                              : "border-green-200 bg-green-50 text-green-700"
                          }
                        >
                          {member.mustSetPassword
                            ? "Pending setup"
                            : "Completed"}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-muted-foreground">
                        {format(new Date(member.createdAt), "MMM d, yyyy")}
                      </TableCell>

                      {isAdmin && (
                        <TableCell className="text-right">
                          {renderActions(member)}
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="space-y-3 p-4 lg:hidden">
            {isLoadingStaff ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading staff...
              </div>
            ) : filteredStaff.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No staff found yet. Create a staff account to see it here.
              </div>
            ) : (
              filteredStaff.map((member, index) => (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="rounded-xl border border-border bg-background p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {member.fullName
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-foreground">
                          {member.fullName}
                        </p>
                        <div className="mt-1 flex items-start gap-1 text-sm text-muted-foreground">
                          <Mail className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                          <span className="break-all">{member.email}</span>
                        </div>
                      </div>
                    </div>

                    {isAdmin && renderActions(member)}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge className={getRoleBadgeClass(member.role)}>
                      {member.role}
                    </Badge>

                    <Badge
                      variant="outline"
                      className={
                        member.isActive !== false
                          ? "border-green-200 bg-green-50 text-green-700"
                          : "bg-muted text-muted-foreground"
                      }
                    >
                      {member.isActive !== false ? "Active" : "Inactive"}
                    </Badge>

                    <Badge
                      variant="outline"
                      className={
                        member.mustSetPassword
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-green-200 bg-green-50 text-green-700"
                      }
                    >
                      {member.mustSetPassword ? "Pending setup" : "Completed"}
                    </Badge>
                  </div>

                  <div className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                    <p>
                      <span className="font-medium text-foreground">
                        Department:
                      </span>{" "}
                      {member.departmentName}
                    </p>
                    <p>
                      <span className="font-medium text-foreground">
                        Joined:
                      </span>{" "}
                      {format(new Date(member.createdAt), "MMM d, yyyy")}
                    </p>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <EditStaffModal
        staff={editingStaff}
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        onSave={handleEditSave}
        totalAdmins={totalAdmins}
      />
    </div>
  );
}
