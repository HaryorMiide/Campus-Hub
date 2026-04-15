import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Pencil, Building2, ArrowRight, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { Department } from "@/types";

type RoutingRow = {
  categoryId: string;
  categoryName: string;
  mappedDepartmentId: string | null;
  mappedDepartmentName: string | null;
};

type RoutingDepartment = {
  id: string;
  name: string;
};

function extractDepartments(payload: any): Department[] {
  const data = payload?.data ?? payload;
  return data?.departments ?? [];
}

function extractRouting(payload: any): {
  routing: RoutingRow[];
  departments: RoutingDepartment[];
} {
  const data = payload?.data ?? payload;

  return {
    routing: data?.routing ?? [],
    departments: data?.departments ?? [],
  };
}

export default function AdminDepartments() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [routing, setRouting] = useState<RoutingRow[]>([]);

  const [isLoadingDepartments, setIsLoadingDepartments] = useState(true);
  const [isLoadingRouting, setIsLoadingRouting] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingRoutingId, setIsUpdatingRoutingId] = useState<string | null>(
    null,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    notificationEmail: "",
  });

  const loadDepartments = async () => {
    try {
      setIsLoadingDepartments(true);
      const payload = await api.get<any>("/admin/departments");
      const departmentList = extractDepartments(payload);
      setDepartments(departmentList);
    } catch (error: any) {
      toast.error("Failed to load departments", {
        description: error?.message || "Something went wrong",
      });
    } finally {
      setIsLoadingDepartments(false);
    }
  };

  const loadRouting = async () => {
    try {
      setIsLoadingRouting(true);
      const payload = await api.get<any>("/categories/routing");
      const routingData = extractRouting(payload);
      setRouting(routingData.routing);
    } catch (error: any) {
      toast.error("Failed to load category routing", {
        description: error?.message || "Something went wrong",
      });
    } finally {
      setIsLoadingRouting(false);
    }
  };

  const loadPageData = async () => {
    await Promise.all([loadDepartments(), loadRouting()]);
  };

  useEffect(() => {
    loadPageData();
  }, []);

  const openCreate = () => {
    setEditingDept(null);
    setFormData({
      name: "",
      notificationEmail: "",
    });
    setModalOpen(true);
  };

  const openEdit = (dept: Department) => {
    setEditingDept(dept);
    setFormData({
      name: dept.name ?? "",
      notificationEmail: dept.notificationEmail ?? "",
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error("Department name is required");
      return;
    }

    try {
      setIsSaving(true);

      if (editingDept) {
        await api.patch(`/admin/departments/${editingDept.id}`, {
          name: formData.name.trim(),
          notificationEmail: formData.notificationEmail.trim() || null,
        });

        toast.success("Department updated");
      } else {
        await api.post("/admin/departments", {
          name: formData.name.trim(),
          notificationEmail: formData.notificationEmail.trim() || null,
        });

        toast.success("Department created");
      }

      setModalOpen(false);
      await Promise.all([loadDepartments(), loadRouting()]);
    } catch (error: any) {
      toast.error(
        editingDept
          ? "Failed to update department"
          : "Failed to create department",
        {
          description: error?.message || "Something went wrong",
        },
      );
    } finally {
      setIsSaving(false);
    }
  };

  const toggleActive = async (dept: Department) => {
    try {
      await api.patch(`/admin/departments/${dept.id}/toggle-active`);
      toast.success(
        dept.isActive ? "Department deactivated" : "Department activated",
      );
      await Promise.all([loadDepartments(), loadRouting()]);
    } catch (error: any) {
      toast.error("Failed to update department status", {
        description: error?.message || "Something went wrong",
      });
    }
  };

  const handleRoutingChange = async (
    categoryId: string,
    mappedDepartmentId: string,
  ) => {
    const nextDepartmentId =
      mappedDepartmentId === "unassigned" ? "" : mappedDepartmentId;

    try {
      setIsUpdatingRoutingId(categoryId);

      const payload = await api.patch<any>(
        `/categories/routing/${categoryId}`,
        {
          mappedDepartmentId: nextDepartmentId,
        },
      );

      const updatedCategory =
        payload?.data?.category ?? payload?.category ?? null;

      setRouting((prev) =>
        prev.map((row) =>
          row.categoryId === categoryId
            ? {
                ...row,
                mappedDepartmentId: updatedCategory?.mappedDepartmentId ?? null,
                mappedDepartmentName:
                  updatedCategory?.mappedDepartmentName ?? null,
              }
            : row,
        ),
      );

      toast.success("Category routing updated");
    } catch (error: any) {
      toast.error("Failed to update category routing", {
        description: error?.message || "Something went wrong",
      });
    } finally {
      setIsUpdatingRoutingId(null);
    }
  };

  const activeDepts = useMemo(
    () => departments.filter((d) => d.isActive),
    [departments],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
          Departments
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Manage departments and incident category routing
        </p>
      </div>

      <Tabs defaultValue="departments" className="space-y-4">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="departments">Departments</TabsTrigger>
          <TabsTrigger value="routing">Category Routing</TabsTrigger>
        </TabsList>

        <TabsContent value="departments" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={openCreate} className="gap-2">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Department</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>

          <Card className="border-border bg-card">
            <CardContent className="p-0">
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="text-muted-foreground">
                        Name
                      </TableHead>
                      <TableHead className="text-muted-foreground">
                        Notification Email
                      </TableHead>
                      <TableHead className="text-muted-foreground">
                        Status
                      </TableHead>
                      <TableHead className="text-right text-muted-foreground">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {isLoadingDepartments ? (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="py-8 text-center text-muted-foreground"
                        >
                          <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Loading departments...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : departments.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="py-8 text-center text-muted-foreground"
                        >
                          No departments found
                        </TableCell>
                      </TableRow>
                    ) : (
                      departments.map((dept, i) => (
                        <motion.tr
                          key={dept.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: i * 0.05 }}
                          className="border-border hover:bg-muted/50"
                        >
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-primary" />
                              {dept.name}
                            </div>
                          </TableCell>

                          <TableCell className="text-muted-foreground">
                            {dept.notificationEmail || "—"}
                          </TableCell>

                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={dept.isActive}
                                onCheckedChange={() => toggleActive(dept)}
                              />
                              <Badge
                                variant="outline"
                                className={
                                  dept.isActive
                                    ? "border-green-200 bg-green-50 text-green-700"
                                    : "bg-muted text-muted-foreground"
                                }
                              >
                                {dept.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </div>
                          </TableCell>

                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEdit(dept)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </motion.tr>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 p-4 md:hidden">
                {isLoadingDepartments ? (
                  <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading departments...
                  </div>
                ) : departments.length === 0 ? (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    No departments found
                  </div>
                ) : (
                  departments.map((dept, i) => (
                    <motion.div
                      key={dept.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="rounded-xl border border-border bg-background p-4"
                    >
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 flex-shrink-0 text-primary" />
                            <p className="font-medium text-foreground">
                              {dept.name}
                            </p>
                          </div>
                          <p className="mt-1 break-all text-sm text-muted-foreground">
                            {dept.notificationEmail || "No notification email"}
                          </p>
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(dept)}
                          className="h-8 w-8 flex-shrink-0"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <Badge
                          variant="outline"
                          className={
                            dept.isActive
                              ? "border-green-200 bg-green-50 text-green-700"
                              : "bg-muted text-muted-foreground"
                          }
                        >
                          {dept.isActive ? "Active" : "Inactive"}
                        </Badge>

                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {dept.isActive ? "On" : "Off"}
                          </span>
                          <Switch
                            checked={dept.isActive}
                            onCheckedChange={() => toggleActive(dept)}
                          />
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="routing" className="space-y-4">
          <Card className="border-border bg-card">
            <CardContent className="p-4 sm:p-6">
              <p className="mb-6 text-sm text-muted-foreground">
                Map each incident category to a department. New incidents will
                be auto-routed accordingly.
              </p>

              {isLoadingRouting ? (
                <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading category routing...
                </div>
              ) : routing.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">
                  No category routing found
                </div>
              ) : (
                <div className="space-y-4">
                  {routing.map((row) => (
                    <div
                      key={row.categoryId}
                      className="rounded-xl border border-border bg-background p-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <Badge
                          variant="outline"
                          className="w-fit justify-center font-medium"
                        >
                          {row.categoryName}
                        </Badge>

                        <div className="hidden sm:block">
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        </div>

                        <Select
                          value={row.mappedDepartmentId ?? "unassigned"}
                          onValueChange={(value) =>
                            handleRoutingChange(row.categoryId, value)
                          }
                          disabled={isUpdatingRoutingId === row.categoryId}
                        >
                          <SelectTrigger className="w-full sm:w-[220px]">
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="unassigned">
                              Unassigned
                            </SelectItem>
                            {activeDepts.map((dept) => (
                              <SelectItem key={dept.id} value={dept.id}>
                                {dept.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <span className="text-sm text-muted-foreground">
                          {isUpdatingRoutingId === row.categoryId
                            ? "Saving..."
                            : row.mappedDepartmentName ||
                              "No department mapped"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingDept ? "Edit Department" : "Add Department"}
            </DialogTitle>
            <DialogDescription>
              {editingDept
                ? "Update department details."
                : "Create a new department."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Department Name</Label>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    name: e.target.value,
                  }))
                }
                placeholder="e.g. Facilities"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Notification Email (optional)</Label>
              <Input
                type="email"
                value={formData.notificationEmail}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    notificationEmail: e.target.value,
                  }))
                }
                placeholder="facilities@usw.ac.uk"
              />
            </div>
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving
                ? editingDept
                  ? "Saving..."
                  : "Creating..."
                : editingDept
                  ? "Save Changes"
                  : "Create Department"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
