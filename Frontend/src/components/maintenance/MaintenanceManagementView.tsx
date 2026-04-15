import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import {
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Calendar,
  User,
  MoreVertical,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NeonMatrixLoader } from "@/components/ui/neon-matrix-loader";
import { CreateMaintenanceModal } from "@/components/maintenance/CreateMaintenanceModal";
import type { MaintenanceStatus, MaintenanceTask } from "@/types";

const getStatusIcon = (status: string) => {
  switch (status) {
    case "SCHEDULED":
      return <Clock className="h-4 w-4" />;
    case "IN_PROGRESS":
      return <AlertCircle className="h-4 w-4" />;
    case "COMPLETED":
      return <CheckCircle className="h-4 w-4" />;
    case "CANCELLED":
      return <XCircle className="h-4 w-4" />;
    default:
      return <Clock className="h-4 w-4" />;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "SCHEDULED":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "IN_PROGRESS":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "COMPLETED":
      return "bg-green-50 text-green-700 border-green-200";
    case "CANCELLED":
      return "bg-red-50 text-red-600 border-red-200";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "LOW":
      return "bg-muted text-muted-foreground";
    case "MEDIUM":
      return "bg-blue-50 text-blue-700";
    case "HIGH":
      return "bg-amber-50 text-amber-700";
    case "URGENT":
      return "bg-red-50 text-red-600";
    default:
      return "bg-muted text-muted-foreground";
  }
};

interface MaintenanceManagementViewProps {
  title: string;
  subtitle: string;
  canCreate: boolean;
  maintenances: MaintenanceTask[];
  isLoading: boolean;
  detailBasePath: string;
  onCreated?: () => void;
  onUpdate: (
    maintenanceId: string,
    data: { status: MaintenanceStatus; progress: number },
  ) => Promise<void>;
}

export function MaintenanceManagementView({
  title,
  subtitle,
  canCreate,
  maintenances,
  isLoading,
  detailBasePath,
  onCreated,
  onUpdate,
}: MaintenanceManagementViewProps) {
  const navigate = useNavigate();
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MaintenanceTask | null>(
    null,
  );
  const [newStatus, setNewStatus] = useState<MaintenanceStatus>("SCHEDULED");
  const [newProgress, setNewProgress] = useState(0);
  const [activeTab, setActiveTab] = useState("active");
  const [isUpdating, setIsUpdating] = useState(false);

  const openEditModal = (item: MaintenanceTask) => {
    setSelectedItem(item);
    setNewStatus(item.status);
    setNewProgress(item.progress);
    setEditModalOpen(true);
  };

  const handleUpdate = async () => {
    if (!selectedItem) return;

    let finalProgress = newProgress;

    if (newStatus === "COMPLETED") finalProgress = 100;
    else if (newStatus === "CANCELLED") finalProgress = 0;
    else if (newStatus === "SCHEDULED" && newProgress > 0) finalProgress = 0;

    try {
      setIsUpdating(true);

      await onUpdate(selectedItem.id, {
        status: newStatus,
        progress: finalProgress,
      });

      toast.success("Maintenance task updated successfully");
      setEditModalOpen(false);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to update maintenance";
      toast.error(message);
    } finally {
      setIsUpdating(false);
    }
  };

  const filtered = useMemo(() => {
    return maintenances.filter((m) => {
      if (activeTab === "active") {
        return m.status === "IN_PROGRESS" || m.status === "SCHEDULED";
      }
      if (activeTab === "completed") {
        return m.status === "COMPLETED" || m.status === "CANCELLED";
      }
      return true;
    });
  }, [maintenances, activeTab]);

  const stats = [
    {
      label: "Scheduled",
      count: maintenances.filter((m) => m.status === "SCHEDULED").length,
      color: "text-blue-600",
    },
    {
      label: "In Progress",
      count: maintenances.filter((m) => m.status === "IN_PROGRESS").length,
      color: "text-amber-600",
    },
    {
      label: "Completed",
      count: maintenances.filter((m) => m.status === "COMPLETED").length,
      color: "text-green-600",
    },
    {
      label: "Cancelled",
      count: maintenances.filter((m) => m.status === "CANCELLED").length,
      color: "text-red-600",
    },
  ];

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <NeonMatrixLoader size="lg" text="Loading maintenance..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          <p className="text-muted-foreground">{subtitle}</p>
        </div>

        {canCreate && (
          <CreateMaintenanceModal onMaintenanceCreated={onCreated} />
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="bg-card border-border">
              <CardContent className="flex items-center justify-between p-4">
                <span className="text-sm text-muted-foreground">
                  {stat.label}
                </span>
                <span className={`text-2xl font-bold ${stat.color}`}>
                  {stat.count}
                </span>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="active">Active Tasks</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid gap-4">
        {filtered.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="border-border bg-card transition-colors hover:border-primary/30">
              <CardContent className="p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {item.description}
                        </p>
                        {item.assignedDepartmentName && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Dept: {item.assignedDepartmentName}
                          </p>
                        )}
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() =>
                              navigate(`${detailBasePath}/${item.id}`)
                            }
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEditModal(item)}>
                            Update Status
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Progress</span>
                        <span>{item.progress}%</span>
                      </div>
                      <Progress value={item.progress} className="h-2" />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 lg:w-48 lg:flex-col">
                    <Badge className={getStatusColor(item.status)}>
                      {getStatusIcon(item.status)}
                      <span className="ml-1">
                        {item.status.replace("_", " ")}
                      </span>
                    </Badge>

                    <Badge
                      variant="outline"
                      className={getPriorityColor(item.priority)}
                    >
                      {item.priority}
                    </Badge>

                    {item.scheduledDate && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(item.scheduledDate), "MMM d, yyyy")}
                      </div>
                    )}

                    {item.assigneeName && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <User className="h-3 w-3" />
                        {item.assigneeName}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}

        {filtered.length === 0 && (
          <Card className="bg-card border-border">
            <CardContent className="p-8 text-center text-muted-foreground">
              No tasks found
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Maintenance Task</DialogTitle>
            <DialogDescription>
              Update "{selectedItem?.title}"
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={newStatus}
                onValueChange={(v) => setNewStatus(v as MaintenanceStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                  <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Progress: {newProgress}%</Label>
              <Slider
                value={[newProgress]}
                onValueChange={(v) => setNewProgress(v[0])}
                max={100}
                step={5}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditModalOpen(false)}
              disabled={isUpdating}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdate} disabled={isUpdating}>
              {isUpdating ? "Updating..." : "Update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
