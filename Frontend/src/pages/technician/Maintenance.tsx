import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import {
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Calendar,
  User,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NeonMatrixLoader } from "@/components/ui/neon-matrix-loader";
import { Button } from "@/components/ui/button";
import { useMaintenances, useUpdateMaintenance } from "@/hooks/useMaintenance";
import type { MaintenanceStatus, MaintenanceTask } from "@/types";

function getStatusIcon(status: string) {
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
}

function getStatusColor(status: string) {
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
}

function getPriorityColor(priority: string) {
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
}

export default function TechnicianMaintenance() {
  const navigate = useNavigate();
  const {
    data: maintenances = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useMaintenances();

  const { mutateAsync: updateMaintenance, isPending: isUpdating } =
    useUpdateMaintenance();

  const [activeTab, setActiveTab] = useState("active");

  const activeTasks = useMemo(
    () =>
      maintenances.filter(
        (item) => item.status === "SCHEDULED" || item.status === "IN_PROGRESS",
      ),
    [maintenances],
  );

  const completedTasks = useMemo(
    () =>
      maintenances.filter(
        (item) => item.status === "COMPLETED" || item.status === "CANCELLED",
      ),
    [maintenances],
  );

  const filteredTasks = useMemo(() => {
    if (activeTab === "active") return activeTasks;
    if (activeTab === "completed") return completedTasks;
    return maintenances;
  }, [activeTab, activeTasks, completedTasks, maintenances]);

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

  const handleQuickStart = async (task: MaintenanceTask) => {
    try {
      await updateMaintenance({
        maintenanceId: task.id,
        data: {
          status: "IN_PROGRESS" as MaintenanceStatus,
          progress: task.progress > 0 ? task.progress : 10,
        },
      });

      toast.success("Maintenance updated successfully");
      await refetch();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update maintenance";
      toast.error(message);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <NeonMatrixLoader size="lg" text="Loading maintenance..." />
      </div>
    );
  }

  if (isError) {
    const message =
      error instanceof Error ? error.message : "Failed to load maintenance";

    return (
      <Card className="border-border bg-card">
        <CardContent className="p-8 text-center">
          <h1 className="text-2xl font-bold text-foreground">
            Maintenance Tasks
          </h1>
          <p className="mt-2 text-destructive">{message}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          My Maintenance Tasks
        </h1>
        <p className="text-muted-foreground">
          View and work on maintenance tasks assigned to you.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-border bg-card">
            <CardContent className="flex items-center justify-between p-4">
              <span className="text-sm text-muted-foreground">
                {stat.label}
              </span>
              <span className={`text-2xl font-bold ${stat.color}`}>
                {stat.count}
              </span>
            </CardContent>
          </Card>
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
        {filteredTasks.length > 0 ? (
          filteredTasks.map((item: MaintenanceTask) => (
            <Card
              key={item.id}
              className="border-border bg-card transition-colors hover:border-primary/30"
            >
              <CardContent className="p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="flex-1 space-y-3">
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {item.description || "No description provided"}
                      </p>
                      {item.assignedDepartmentName && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Dept: {item.assignedDepartmentName}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Progress</span>
                        <span>{item.progress}%</span>
                      </div>
                      <Progress value={item.progress} className="h-2" />
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={() =>
                          navigate(`/technician/maintenance/${item.id}`)
                        }
                      >
                        <Eye className="h-4 w-4" />
                        View Details
                      </Button>

                      {item.status === "SCHEDULED" && (
                        <Button
                          size="sm"
                          onClick={() => handleQuickStart(item)}
                          disabled={isUpdating}
                        >
                          Start Task
                        </Button>
                      )}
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
          ))
        ) : (
          <Card className="border-border bg-card">
            <CardContent className="p-8 text-center text-muted-foreground">
              No maintenance tasks found
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
