import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Plus, Pencil, Building2, Power } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  useAdminBuildings,
  useCreateBuilding,
  useUpdateBuilding,
  useToggleBuildingActive,
} from "@/hooks/useIncidents";
import type { Building } from "@/types";

export default function AdminBuildings() {
  const { data: buildings = [], isLoading } = useAdminBuildings();
  const { mutateAsync: createBuilding, isPending: isCreating } =
    useCreateBuilding();
  const { mutateAsync: updateBuilding, isPending: isUpdating } =
    useUpdateBuilding();
  const { mutateAsync: toggleBuildingActive, isPending: isToggling } =
    useToggleBuildingActive();

  const [modalOpen, setModalOpen] = useState(false);
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<Building | null>(null);
  const [togglingBuilding, setTogglingBuilding] = useState<Building | null>(
    null,
  );

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
  });

  const isSubmitting = isCreating || isUpdating;

  const activeBuildingsCount = useMemo(
    () => buildings.filter((building) => building.isActive !== false).length,
    [buildings],
  );

  const openCreateModal = () => {
    setEditingBuilding(null);
    setFormData({ name: "", code: "", description: "" });
    setModalOpen(true);
  };

  const openEditModal = (building: Building) => {
    setEditingBuilding(building);
    setFormData({
      name: building.name,
      code: building.code || "",
      description: building.description || "",
    });
    setModalOpen(true);
  };

  const openToggleDialog = (building: Building) => {
    setTogglingBuilding(building);
    setToggleDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.code.trim()) {
      toast.error("Building name and code are required.");
      return;
    }

    try {
      if (editingBuilding) {
        await updateBuilding({
          buildingId: editingBuilding.id,
          data: {
            name: formData.name.trim(),
            code: formData.code.trim(),
            description: formData.description.trim() || undefined,
          },
        });

        toast.success("Building updated successfully");
      } else {
        await createBuilding({
          name: formData.name.trim(),
          code: formData.code.trim(),
          description: formData.description.trim() || undefined,
        });

        toast.success("Building created successfully");
      }

      setModalOpen(false);
      setEditingBuilding(null);
      setFormData({ name: "", code: "", description: "" });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to save building";
      toast.error(message);
    }
  };

  const handleToggleActive = async () => {
    if (!togglingBuilding) return;

    try {
      await toggleBuildingActive(togglingBuilding.id);
      toast.success(
        `Building ${togglingBuilding.isActive === false ? "activated" : "deactivated"} successfully`,
      );
      setToggleDialogOpen(false);
      setTogglingBuilding(null);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to update building status";
      toast.error(message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">
            Buildings
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Manage campus buildings and building activity
          </p>
        </div>

        <Button onClick={openCreateModal} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Building
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border-border bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Buildings
                  </p>
                  <p className="text-3xl font-bold text-foreground">
                    {buildings.length}
                  </p>
                </div>
                <div className="rounded-xl bg-primary/10 p-3">
                  <Building2 className="h-6 w-6 text-primary" />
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
                    Active Buildings
                  </p>
                  <p className="text-3xl font-bold text-foreground">
                    {activeBuildingsCount}
                  </p>
                </div>
                <div className="rounded-xl bg-green-500/10 p-3">
                  <Power className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="border-border bg-card">
          <CardContent className="p-0">
            <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Building Name</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Incidents</TableHead>
                    <TableHead>Maintenance</TableHead>
                    <TableHead>Created Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="py-8 text-center text-muted-foreground"
                      >
                        Loading buildings...
                      </TableCell>
                    </TableRow>
                  ) : buildings.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="py-8 text-center text-muted-foreground"
                      >
                        No buildings found. Add one to get started.
                      </TableCell>
                    </TableRow>
                  ) : (
                    buildings.map((building) => (
                      <TableRow key={building.id}>
                        <TableCell className="font-medium">
                          {building.name}
                        </TableCell>

                        <TableCell>
                          <span className="rounded bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">
                            {building.code || "—"}
                          </span>
                        </TableCell>

                        <TableCell className="max-w-[220px] truncate text-sm text-muted-foreground">
                          {building.description || "—"}
                        </TableCell>

                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              building.isActive === false
                                ? "border-red-200 bg-red-50 text-red-700"
                                : "border-green-200 bg-green-50 text-green-700"
                            }
                          >
                            {building.isActive === false
                              ? "Inactive"
                              : "Active"}
                          </Badge>
                        </TableCell>

                        <TableCell>{building.incidentsCount ?? 0}</TableCell>
                        <TableCell>{building.maintenanceCount ?? 0}</TableCell>

                        <TableCell className="text-sm text-muted-foreground">
                          {building.createdAt
                            ? format(
                                new Date(building.createdAt),
                                "MMM d, yyyy",
                              )
                            : "—"}
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openEditModal(building)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              className={
                                building.isActive === false
                                  ? "text-green-700 hover:text-green-700"
                                  : "text-amber-700 hover:text-amber-700"
                              }
                              onClick={() => openToggleDialog(building)}
                            >
                              {building.isActive === false
                                ? "Activate"
                                : "Deactivate"}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="space-y-3 p-4 lg:hidden">
              {isLoading ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  Loading buildings...
                </div>
              ) : buildings.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No buildings found. Add one to get started.
                </div>
              ) : (
                buildings.map((building, index) => (
                  <motion.div
                    key={building.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    className="rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-foreground">
                            {building.name}
                          </p>
                          <span className="rounded bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">
                            {building.code || "—"}
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-muted-foreground">
                          {building.description || "No description"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Badge
                        variant="outline"
                        className={
                          building.isActive === false
                            ? "border-red-200 bg-red-50 text-red-700"
                            : "border-green-200 bg-green-50 text-green-700"
                        }
                      >
                        {building.isActive === false ? "Inactive" : "Active"}
                      </Badge>

                      <Badge variant="outline">
                        {building.incidentsCount ?? 0} incidents
                      </Badge>

                      <Badge variant="outline">
                        {building.maintenanceCount ?? 0} maintenance
                      </Badge>
                    </div>

                    <div className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                      <p>
                        <span className="font-medium text-foreground">
                          Created:
                        </span>{" "}
                        {building.createdAt
                          ? format(new Date(building.createdAt), "MMM d, yyyy")
                          : "—"}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(building)}
                      >
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        className={
                          building.isActive === false
                            ? "text-green-700 hover:text-green-700"
                            : "text-amber-700 hover:text-amber-700"
                        }
                        onClick={() => openToggleDialog(building)}
                      >
                        {building.isActive === false
                          ? "Activate"
                          : "Deactivate"}
                      </Button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingBuilding ? "Edit Building" : "Add Building"}
            </DialogTitle>
            <DialogDescription>
              {editingBuilding
                ? `Update details for ${editingBuilding.name}`
                : "Add a new campus building"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Building Name *</Label>
              <Input
                id="name"
                placeholder="e.g., Engineering Block"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="code">Code *</Label>
              <Input
                id="code"
                placeholder="e.g., ENG-B"
                value={formData.code}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, code: e.target.value }))
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Optional description..."
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                rows={3}
              />
            </div>

            <DialogFooter className="flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? editingBuilding
                    ? "Updating..."
                    : "Creating..."
                  : editingBuilding
                    ? "Update Building"
                    : "Add Building"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={toggleDialogOpen} onOpenChange={setToggleDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {togglingBuilding?.isActive === false
                ? "Activate Building"
                : "Deactivate Building"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {togglingBuilding?.isActive === false
                ? `Are you sure you want to activate "${togglingBuilding?.name}"?`
                : `Are you sure you want to deactivate "${togglingBuilding?.name}"? This will hide it from student-facing building lists.`}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="flex-col gap-2 sm:flex-row">
            <AlertDialogCancel disabled={isToggling}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleToggleActive}
              disabled={isToggling}
            >
              {isToggling
                ? togglingBuilding?.isActive === false
                  ? "Activating..."
                  : "Deactivating..."
                : togglingBuilding?.isActive === false
                  ? "Activate"
                  : "Deactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
