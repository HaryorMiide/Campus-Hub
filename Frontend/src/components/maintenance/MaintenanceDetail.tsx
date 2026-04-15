import React, { useMemo, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { format } from "date-fns";
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Wrench,
  Building2,
  MapPin,
  User,
  Layers3,
  Link as LinkIcon,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { NeonMatrixLoader } from "@/components/ui/neon-matrix-loader";
import { useMaintenance, useUpdateMaintenance } from "@/hooks/useMaintenance";
import type { MaintenanceStatus } from "@/types";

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

function getRoleBasePath(pathname: string) {
  if (pathname.startsWith("/admin")) return "/admin/maintenance";
  if (pathname.startsWith("/supervisor")) return "/supervisor/maintenance";
  if (pathname.startsWith("/technician")) return "/technician/maintenance";
  return "/admin/maintenance";
}

export default function MaintenanceDetail() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id = "" } = useParams();

  const basePath = useMemo(
    () => getRoleBasePath(location.pathname),
    [location.pathname],
  );

  const {
    data: maintenance,
    isLoading,
    isError,
    error,
    refetch,
  } = useMaintenance(id, !!id);

  const { mutateAsync: updateMaintenance, isPending: isUpdating } =
    useUpdateMaintenance();

  const [newStatus, setNewStatus] = useState<MaintenanceStatus>("SCHEDULED");
  const [newProgress, setNewProgress] = useState(0);

  React.useEffect(() => {
    if (maintenance) {
      setNewStatus(maintenance.status);
      setNewProgress(maintenance.progress ?? 0);
    }
  }, [maintenance]);

  const handleUpdate = async () => {
    if (!maintenance) return;

    let finalProgress = newProgress;

    if (newStatus === "COMPLETED") finalProgress = 100;
    else if (newStatus === "CANCELLED") finalProgress = 0;
    else if (newStatus === "SCHEDULED" && finalProgress > 0) finalProgress = 0;

    try {
      await updateMaintenance({
        maintenanceId: maintenance.id,
        data: {
          status: newStatus,
          progress: finalProgress,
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
        <NeonMatrixLoader size="lg" text="Loading maintenance details..." />
      </div>
    );
  }

  if (isError || !maintenance) {
    const message =
      error instanceof Error ? error.message : "Failed to load maintenance";

    return (
      <Card className="border-border bg-card">
        <CardContent className="p-8 text-center">
          <h1 className="text-2xl font-bold text-foreground">
            Maintenance Details
          </h1>
          <p className="mt-2 text-destructive">{message}</p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => navigate(basePath)}
          >
            Back
          </Button>
        </CardContent>
      </Card>
    );
  }

  const extra = maintenance as typeof maintenance & {
    type?: string | null;
    buildingName?: string | null;
    locationDetail?: string | null;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => navigate(basePath)}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Maintenance Details
            </h1>
            <p className="text-muted-foreground">
              View and update this maintenance task.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge className={getStatusColor(maintenance.status)}>
            {getStatusIcon(maintenance.status)}
            <span className="ml-1">{maintenance.status.replace("_", " ")}</span>
          </Badge>

          <Badge
            variant="outline"
            className={getPriorityColor(maintenance.priority)}
          >
            {maintenance.priority}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg">{maintenance.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">
                  Description
                </Label>
                <p className="mt-1 text-sm text-foreground">
                  {maintenance.description || "No description provided"}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <Wrench className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Type
                    </Label>
                    <p className="text-sm text-foreground">
                      {extra.type || "Not specified"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Building2 className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Building
                    </Label>
                    <p className="text-sm text-foreground">
                      {extra.buildingName || "Not specified"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Location Detail
                    </Label>
                    <p className="text-sm text-foreground">
                      {extra.locationDetail || "Not specified"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Layers3 className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Department
                    </Label>
                    <p className="text-sm text-foreground">
                      {maintenance.assignedDepartmentName || "Not assigned"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Assignee
                    </Label>
                    <p className="text-sm text-foreground">
                      {maintenance.assigneeName || "Not assigned"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Scheduled Date
                    </Label>
                    <p className="text-sm text-foreground">
                      {maintenance.scheduledDate
                        ? format(
                            new Date(maintenance.scheduledDate),
                            "MMM d, yyyy",
                          )
                        : "Not scheduled"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <LinkIcon className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Source Incident
                    </Label>
                    <p className="text-sm text-foreground">
                      {maintenance.sourceIncidentId || "None"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <RefreshCw className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Last Updated
                    </Label>
                    <p className="text-sm text-foreground">
                      {maintenance.updatedAt
                        ? format(
                            new Date(maintenance.updatedAt),
                            "MMM d, yyyy p",
                          )
                        : "Not available"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Progress</span>
                  <span>{maintenance.progress ?? 0}%</span>
                </div>
                <Progress value={maintenance.progress ?? 0} className="h-3" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg">Update Task</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={newStatus}
                  onValueChange={(value) =>
                    setNewStatus(value as MaintenanceStatus)
                  }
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

              <div className="space-y-3">
                <Label>Progress: {newProgress}%</Label>
                <Slider
                  value={[newProgress]}
                  onValueChange={(value) => setNewProgress(value[0])}
                  max={100}
                  step={5}
                />
              </div>

              <Button
                onClick={handleUpdate}
                disabled={isUpdating}
                className="w-full"
              >
                {isUpdating ? "Updating..." : "Save Changes"}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg">Task Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <span className="text-muted-foreground">Created:</span>{" "}
                <span className="text-foreground">
                  {maintenance.createdAt
                    ? format(new Date(maintenance.createdAt), "MMM d, yyyy p")
                    : "Not available"}
                </span>
              </div>

              <div>
                <span className="text-muted-foreground">Task ID:</span>{" "}
                <span className="break-all text-foreground">
                  {maintenance.id}
                </span>
              </div>

              {maintenance.sourceIncidentId && (
                <div>
                  <span className="text-muted-foreground">Incident ID:</span>{" "}
                  <span className="break-all text-foreground">
                    {maintenance.sourceIncidentId}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
