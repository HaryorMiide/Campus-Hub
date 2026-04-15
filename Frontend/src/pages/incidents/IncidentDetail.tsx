import React from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Building2,
  MapPin,
  Calendar,
  Clock,
  Loader2,
  Image as ImageIcon,
  Video,
  User,
  Wrench,
  Tag,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useAdminIncident,
  useIncident,
  useStaffIncident,
} from "@/hooks/useIncidents";
import type { IncidentStatus, IncidentWithHistory } from "@/types";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const getStatusBadgeClass = (status: IncidentStatus) => {
  switch (status) {
    case "PENDING":
      return "status-pending";
    case "IN_PROGRESS":
      return "status-in-progress";
    case "RESOLVED":
      return "status-resolved";
    case "CLOSED":
      return "status-closed";
    default:
      return "";
  }
};

const getMediaUrl = (url?: string) => {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${API_BASE_URL}${url}`;
};

const getIncidentCategoryLabel = (incident: IncidentWithHistory) => {
  const categoryName = incident.category?.name ?? "Uncategorized";

  if (
    categoryName === "Other" &&
    incident.customCategoryName &&
    incident.customCategoryName.trim()
  ) {
    return `Other: ${incident.customCategoryName.trim()}`;
  }

  return categoryName;
};

const IncidentDetail = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();

  const isAdminRoute = location.pathname.startsWith("/admin/");
  const isSupervisorRoute = location.pathname.startsWith("/supervisor/");
  const isTechnicianRoute = location.pathname.startsWith("/technician/");
  const isStaffRoute = isSupervisorRoute || isTechnicianRoute;

  const {
    data: studentIncident,
    isLoading: studentLoading,
    error: studentError,
  } = useIncident(id || "", !isAdminRoute && !isStaffRoute);

  const {
    data: adminIncident,
    isLoading: adminLoading,
    error: adminError,
  } = useAdminIncident(id || "", isAdminRoute);

  const {
    data: staffIncident,
    isLoading: staffLoading,
    error: staffError,
  } = useStaffIncident(id || "", isStaffRoute);

  const incident = isAdminRoute
    ? adminIncident
    : isStaffRoute
      ? staffIncident
      : studentIncident;

  const isLoading = isAdminRoute
    ? adminLoading
    : isStaffRoute
      ? staffLoading
      : studentLoading;

  const error = isAdminRoute
    ? adminError
    : isStaffRoute
      ? staffError
      : studentError;

  const backHref = isAdminRoute
    ? "/admin/incidents"
    : isSupervisorRoute
      ? "/supervisor/incidents"
      : isTechnicianRoute
        ? "/technician/incidents"
        : "/student/my-incidents";

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading incident details...</p>
        </div>
      </div>
    );
  }

  if (error || !incident) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Card className="border-border bg-white p-8 text-center">
          <p className="mb-4 text-red-600">Failed to load incident</p>
          <p className="text-muted-foreground">
            {error instanceof Error ? error.message : "Incident not found"}
          </p>
          <Link to={backHref}>
            <Button variant="outline" className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to incidents
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const categoryLabel = getIncidentCategoryLabel(incident);

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="container mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Link to={backHref}>
            <Button
              variant="ghost"
              className="mb-6 h-9 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to incidents
            </Button>
          </Link>

          <Card className="border-border bg-white p-6 md:p-8">
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <h1 className="mb-2 text-xl font-bold text-foreground md:text-2xl">
                  {incident.title}
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="outline"
                    className={cn(getStatusBadgeClass(incident.status))}
                  >
                    {incident.status.replace("_", " ")}
                  </Badge>
                  <Badge variant="secondary" className="bg-gray-100">
                    {categoryLabel}
                  </Badge>
                  {incident.routedDepartment?.name && (
                    <Badge variant="secondary" className="bg-gray-100">
                      {incident.routedDepartment.name}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {incident.media && incident.media.length > 0 && (
              <div className="mb-6 grid gap-4 md:grid-cols-2">
                {incident.media.map((item) => {
                  const mediaUrl = getMediaUrl(item.url);
                  const isVideo = item.type === "VIDEO";

                  return (
                    <div
                      key={item.id}
                      className="overflow-hidden rounded-lg border border-border bg-gray-50"
                    >
                      {isVideo ? (
                        <video
                          src={mediaUrl}
                          controls
                          className="h-64 w-full bg-black object-cover"
                        />
                      ) : (
                        <img
                          src={mediaUrl}
                          alt={incident.title}
                          className="h-64 w-full object-cover"
                        />
                      )}

                      <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
                        {isVideo ? (
                          <Video className="h-4 w-4" />
                        ) : (
                          <ImageIcon className="h-4 w-4" />
                        )}
                        <span className="truncate">
                          {item.fileName || item.type}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mb-6 grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Tag className="mt-0.5 h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Category</p>
                    <p className="text-foreground">{categoryLabel}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Building2 className="mt-0.5 h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Building</p>
                    <p className="text-foreground">
                      {incident.building.code
                        ? `${incident.building.name} (${incident.building.code})`
                        : incident.building.name}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Location</p>
                    <p className="text-foreground">{incident.locationDetail}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Reported on</p>
                    <p className="text-foreground">
                      {new Date(incident.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                {incident.reportedBy?.name && (
                  <div className="flex items-start gap-3">
                    <User className="mt-0.5 h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Reported by
                      </p>
                      <p className="text-foreground">
                        {incident.reportedBy.name}
                      </p>
                    </div>
                  </div>
                )}

                {incident.assignedTo?.name && (
                  <div className="flex items-start gap-3">
                    <Wrench className="mt-0.5 h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Assigned to
                      </p>
                      <p className="text-foreground">
                        {incident.assignedTo.name}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 text-sm text-muted-foreground">
                  Description
                </p>
                <p className="whitespace-pre-wrap text-foreground">
                  {incident.description}
                </p>
              </div>
            </div>

            <div className="border-t border-border pt-6">
              <h2 className="mb-4 text-lg font-semibold text-foreground">
                Status History
              </h2>

              {incident.statusHistory && incident.statusHistory.length > 0 ? (
                <div className="space-y-4">
                  {incident.statusHistory.map((entry, index) => (
                    <div
                      key={entry.id}
                      className="relative flex items-start gap-4"
                    >
                      {index < incident.statusHistory.length - 1 && (
                        <div className="absolute left-2.5 top-6 h-full w-0.5 bg-gray-200" />
                      )}

                      <div className="mt-0.5 h-5 w-5 flex-shrink-0 rounded-full border-2 border-primary bg-primary/10" />

                      <div className="flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs",
                              getStatusBadgeClass(entry.status),
                            )}
                          >
                            {entry.status.replace("_", " ")}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            by {entry.changedBy?.name || "System"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {new Date(entry.createdAt).toLocaleString()}
                        </div>

                        {entry.note && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {entry.note}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No history available.</p>
              )}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default IncidentDetail;
