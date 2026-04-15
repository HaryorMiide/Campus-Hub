import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { format } from "date-fns";
import {
  ArrowLeft,
  AlertTriangle,
  Building2,
  MapPin,
  Wrench,
  User,
  Layers3,
  Clock3,
  Link as LinkIcon,
} from "lucide-react";
import { useSupervisorHotspotDetail } from "@/hooks/useIncidents";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

function getStatusBadgeClass(status: string) {
  switch (status) {
    case "PENDING":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "IN_PROGRESS":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "RESOLVED":
      return "bg-green-50 text-green-700 border-green-200";
    case "CLOSED":
      return "bg-gray-100 text-gray-700 border-gray-200";
    case "SCHEDULED":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "COMPLETED":
      return "bg-green-50 text-green-700 border-green-200";
    case "CANCELLED":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-gray-100 text-gray-700 border-gray-200";
  }
}

function getPriorityBadgeClass(priority: string) {
  switch (priority) {
    case "LOW":
      return "bg-gray-100 text-gray-700 border-gray-200";
    case "MEDIUM":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "HIGH":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "URGENT":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-gray-100 text-gray-700 border-gray-200";
  }
}

function getDisplayName(
  user?: { name?: string; fullName?: string; email?: string } | null,
) {
  return user?.fullName || user?.name || user?.email || "Unknown";
}

export default function SupervisorHotspotDetail() {
  const navigate = useNavigate();
  const { buildingId } = useParams();

  const { data, isLoading } = useSupervisorHotspotDetail(buildingId);

  const building = data?.building;
  const incidents = data?.incidents ?? [];
  const maintenanceTasks = data?.maintenanceTasks ?? [];
  const totalActivity = incidents.length + maintenanceTasks.length;

  if (isLoading) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Loading hotspot...
      </div>
    );
  }

  if (!building) {
    return (
      <div className="space-y-4">
        <Button
          variant="outline"
          onClick={() => navigate("/supervisor/hotspots")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Hotspots
        </Button>

        <Card className="border-border bg-white">
          <CardContent className="p-8 text-center text-muted-foreground">
            Hotspot not found
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Button
        variant="outline"
        onClick={() => navigate("/supervisor/hotspots")}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Hotspots
      </Button>

      <div>
        <h1 className="text-2xl font-bold text-foreground">{building.name}</h1>
        <p className="text-muted-foreground">
          Department-scoped building hotspot detail
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Building Code</p>
                <p className="text-2xl font-bold text-foreground">
                  {building.code || "N/A"}
                </p>
              </div>
              <Building2 className="h-6 w-6 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Incidents</p>
                <p className="text-2xl font-bold text-foreground">
                  {incidents.length}
                </p>
              </div>
              <AlertTriangle className="h-6 w-6 text-amber-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Maintenance Tasks
                </p>
                <p className="text-2xl font-bold text-foreground">
                  {maintenanceTasks.length}
                </p>
              </div>
              <Wrench className="h-6 w-6 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border bg-white">
        <CardContent className="space-y-4 p-6">
          <div className="flex items-start gap-3">
            <MapPin className="mt-1 h-5 w-5 text-primary" />
            <div>
              <h2 className="font-semibold text-foreground">
                Building Overview
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {building.description || "No description available"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{totalActivity} total activity</Badge>
            <Badge variant="outline">{incidents.length} incidents</Badge>
            <Badge variant="outline">{maintenanceTasks.length} tasks</Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-white">
        <CardContent className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xl font-semibold text-foreground">Incidents</h3>
            <Badge variant="outline">{incidents.length}</Badge>
          </div>

          {incidents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No incidents found for this building.
            </p>
          ) : (
            <div className="space-y-4">
              {incidents.map((incident) => (
                <div
                  key={incident.id}
                  className="rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-semibold text-foreground">
                          {incident.title}
                        </h4>
                        <Badge
                          variant="outline"
                          className={getStatusBadgeClass(incident.status)}
                        >
                          {incident.status.replaceAll("_", " ")}
                        </Badge>
                      </div>

                      {incident.description && (
                        <p className="text-sm text-muted-foreground">
                          {incident.description}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Layers3 className="h-4 w-4" />
                          {incident.category?.name || "No category"}
                        </span>

                        <span className="flex items-center gap-1">
                          <Building2 className="h-4 w-4" />
                          {incident.routedDepartment?.name || "No department"}
                        </span>

                        <span className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          Reporter: {getDisplayName(incident.reportedBy)}
                        </span>

                        <span className="flex items-center gap-1">
                          <Wrench className="h-4 w-4" />
                          Assigned: {getDisplayName(incident.assignedTo)}
                        </span>
                      </div>
                    </div>

                    <div className="text-sm text-muted-foreground">
                      {incident.createdAt
                        ? format(new Date(incident.createdAt), "MMM d, yyyy")
                        : "—"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border bg-white">
        <CardContent className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xl font-semibold text-foreground">
              Maintenance Tasks
            </h3>
            <Badge variant="outline">{maintenanceTasks.length}</Badge>
          </div>

          {maintenanceTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No maintenance tasks found for this building.
            </p>
          ) : (
            <div className="space-y-4">
              {maintenanceTasks.map((task) => (
                <div
                  key={task.id}
                  className="rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-semibold text-foreground">
                          {task.title}
                        </h4>

                        <Badge
                          variant="outline"
                          className={getStatusBadgeClass(task.status)}
                        >
                          {task.status.replaceAll("_", " ")}
                        </Badge>

                        <Badge
                          variant="outline"
                          className={getPriorityBadgeClass(task.priority)}
                        >
                          {task.priority}
                        </Badge>
                      </div>

                      {task.description && (
                        <p className="text-sm text-muted-foreground">
                          {task.description}
                        </p>
                      )}

                      <div className="grid gap-2 text-sm text-muted-foreground md:grid-cols-2">
                        <span className="flex items-center gap-1">
                          <Building2 className="h-4 w-4" />
                          Department: {task.department?.name || "No department"}
                        </span>

                        <span className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          Assigned: {getDisplayName(task.assignedTo)}
                        </span>

                        <span className="flex items-center gap-1">
                          <LinkIcon className="h-4 w-4" />
                          Linked incident:{" "}
                          {task.linkedIncident?.title || "None"}
                        </span>

                        <span className="flex items-center gap-1">
                          <Clock3 className="h-4 w-4" />
                          {task.scheduledDate
                            ? `Scheduled ${format(new Date(task.scheduledDate), "MMM d, yyyy")}`
                            : task.createdAt
                              ? `Created ${format(new Date(task.createdAt), "MMM d, yyyy")}`
                              : "No date"}
                        </span>
                      </div>

                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Progress</span>
                          <span>{task.progress ?? 0}%</span>
                        </div>
                        <Progress value={task.progress ?? 0} className="h-2" />
                      </div>
                    </div>

                    <div className="text-sm text-muted-foreground">
                      {task.createdAt
                        ? format(new Date(task.createdAt), "MMM d, yyyy")
                        : "—"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
