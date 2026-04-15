import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { format } from "date-fns";
import {
  Eye,
  Image as ImageIcon,
  MoreVertical,
  RefreshCw,
  Search,
  UserCog,
  RotateCcw,
  Video,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { NeonMatrixLoader } from "@/components/ui/neon-matrix-loader";
import {
  useAdminIncidents,
  useAdminUpdateIncidentStatus,
  useStaffUpdateIncidentStatus,
  useSupervisorIncidents,
  useTechnicianIncidents,
} from "@/hooks/useIncidents";
import { AssignIncidentModal } from "@/components/admin/AssignIncidentModal";
import { ConvertIncidentToMaintenanceModal } from "@/components/maintenance/ConvertIncidentToMaintenanceModal";
import { useMe } from "@/hooks/useAuth";
import type { Incident, IncidentStatus } from "@/types";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const getMediaUrl = (url?: string) => {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${API_BASE_URL}${url}`;
};

const getStatusBadgeClass = (status: string) => {
  switch (status) {
    case "PENDING":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "IN_PROGRESS":
      return "bg-primary/10 text-primary border-primary/20";
    case "RESOLVED":
      return "bg-green-50 text-green-700 border-green-200";
    case "CLOSED":
      return "bg-muted text-muted-foreground border-border";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
};

const getIncidentCategoryLabel = (incident: Incident) => {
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

type QuickFilter = "ALL" | "UNASSIGNED" | "ASSIGNED" | "RESOLVED_CLOSED";

export default function AdminIncidents() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const { data: me } = useMe();

  const isAdmin = me?.role === "ADMIN";
  const isSupervisor = me?.role === "SUPERVISOR";
  const isTechnician = me?.role === "TECHNICIAN";

  const [search, setSearch] = useState(initialQ);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("ALL");

  const [assignIncidentTarget, setAssignIncidentTarget] =
    useState<Incident | null>(null);
  const [statusIncidentTarget, setStatusIncidentTarget] =
    useState<Incident | null>(null);
  const [convertIncidentTarget, setConvertIncidentTarget] =
    useState<Incident | null>(null);
  const [nextStatus, setNextStatus] = useState<IncidentStatus>("PENDING");
  const [statusNote, setStatusNote] = useState("");

  const adminQuery = useAdminIncidents();
  const supervisorQuery = useSupervisorIncidents();
  const technicianQuery = useTechnicianIncidents();

  const activeQuery = isAdmin
    ? adminQuery
    : isSupervisor
      ? supervisorQuery
      : technicianQuery;

  const { data: incidents = [], isLoading, refetch, isFetching } = activeQuery;

  const { mutateAsync: updateAdminStatus, isPending: isUpdatingAdminStatus } =
    useAdminUpdateIncidentStatus();

  const { mutateAsync: updateStaffStatus, isPending: isUpdatingStaffStatus } =
    useStaffUpdateIncidentStatus();

  const isUpdatingStatus = isAdmin
    ? isUpdatingAdminStatus
    : isUpdatingStaffStatus;

  const categoryOptions = useMemo(() => {
    const names = Array.from(
      new Set(incidents.map((incident) => getIncidentCategoryLabel(incident))),
    );
    return ["ALL", ...names];
  }, [incidents]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((incident) => {
      const searchValue = search.trim().toLowerCase();
      const categoryLabel = getIncidentCategoryLabel(incident);

      const matchesSearch =
        !searchValue ||
        incident.title?.toLowerCase().includes(searchValue) ||
        incident.description?.toLowerCase().includes(searchValue) ||
        categoryLabel.toLowerCase().includes(searchValue) ||
        incident.building?.name?.toLowerCase().includes(searchValue) ||
        incident.locationDetail?.toLowerCase().includes(searchValue) ||
        incident.routedDepartment?.name?.toLowerCase().includes(searchValue) ||
        incident.assignedTo?.name?.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "ALL" || incident.status === statusFilter;

      const matchesCategory =
        categoryFilter === "ALL" || categoryLabel === categoryFilter;

      const matchesQuickFilter =
        quickFilter === "ALL"
          ? true
          : quickFilter === "UNASSIGNED"
            ? !incident.assignedTo
            : quickFilter === "ASSIGNED"
              ? !!incident.assignedTo
              : incident.status === "RESOLVED" || incident.status === "CLOSED";

      return (
        matchesSearch && matchesStatus && matchesCategory && matchesQuickFilter
      );
    });
  }, [incidents, search, statusFilter, categoryFilter, quickFilter]);

  const handleSearch = (value: string) => {
    setSearch(value);
    if (value.trim()) {
      setSearchParams({ q: value });
    } else {
      setSearchParams({});
    }
  };

  const openStatusModal = (incident: Incident) => {
    setStatusIncidentTarget(incident);
    setNextStatus(incident.status);
    setStatusNote("");
  };

  const handleStatusUpdate = async () => {
    if (!statusIncidentTarget) return;

    try {
      if (isAdmin) {
        await updateAdminStatus({
          incidentId: statusIncidentTarget.id,
          data: {
            status: nextStatus,
            note: statusNote.trim() || undefined,
          },
        });
      } else {
        await updateStaffStatus({
          incidentId: statusIncidentTarget.id,
          data: {
            status: nextStatus,
            note: statusNote.trim() || undefined,
          },
        });
      }

      toast.success("Incident status updated successfully");
      setStatusIncidentTarget(null);
      setStatusNote("");
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to update status";
      toast.error(message);
    }
  };

  const getPageTitle = () => {
    if (isAdmin) return "All Incidents";
    if (isSupervisor) return "Department Incidents";
    return "My Assigned Incidents";
  };

  const getDetailPath = (incidentId: string) => {
    if (isAdmin) return `/admin/incidents/${incidentId}`;
    if (isSupervisor) return `/supervisor/incidents/${incidentId}`;
    return `/technician/incidents/${incidentId}`;
  };

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <NeonMatrixLoader size="lg" text="Loading incidents..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">
            {getPageTitle()}
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Incident management workspace
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() => refetch()}
          className="gap-2"
          disabled={isFetching}
        >
          <RefreshCw
            className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant={quickFilter === "ALL" ? "default" : "outline"}
          onClick={() => setQuickFilter("ALL")}
          size="sm"
        >
          All
        </Button>
        <Button
          variant={quickFilter === "UNASSIGNED" ? "default" : "outline"}
          onClick={() => setQuickFilter("UNASSIGNED")}
          size="sm"
        >
          Unassigned
        </Button>
        <Button
          variant={quickFilter === "ASSIGNED" ? "default" : "outline"}
          onClick={() => setQuickFilter("ASSIGNED")}
          size="sm"
        >
          Assigned
        </Button>
        <Button
          variant={quickFilter === "RESOLVED_CLOSED" ? "default" : "outline"}
          onClick={() => setQuickFilter("RESOLVED_CLOSED")}
          size="sm"
        >
          Resolved / Closed
        </Button>
      </div>

      <Card className="border-border bg-card">
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 lg:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search incidents..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                className="bg-background pl-9"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full bg-background lg:w-44">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
              </SelectContent>
            </Select>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full bg-background lg:w-52">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {categoryOptions.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category === "ALL" ? "All Categories" : category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardContent className="p-0">
          <div className="hidden xl:block">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="w-[60px]"></TableHead>
                  <TableHead className="text-muted-foreground">Title</TableHead>
                  <TableHead className="text-muted-foreground">
                    Category
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    Department
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    Assigned To
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    Status
                  </TableHead>
                  <TableHead className="text-muted-foreground">Date</TableHead>
                  <TableHead className="text-right text-muted-foreground">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredIncidents.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No incidents found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredIncidents.map((incident) => {
                    const firstMedia = incident.media?.[0];
                    const mediaUrl = getMediaUrl(firstMedia?.url);
                    const categoryLabel = getIncidentCategoryLabel(incident);

                    return (
                      <TableRow
                        key={incident.id}
                        className="border-border hover:bg-muted/50"
                      >
                        <TableCell>
                          {firstMedia ? (
                            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-md bg-muted">
                              {firstMedia.type === "VIDEO" ? (
                                <Video className="h-4 w-4 text-muted-foreground" />
                              ) : (
                                <img
                                  src={mediaUrl}
                                  alt={incident.title}
                                  className="h-full w-full object-cover"
                                />
                              )}
                            </div>
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
                              <ImageIcon className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="max-w-[240px]">
                          <div className="font-medium">{incident.title}</div>
                          <div className="line-clamp-1 text-xs text-muted-foreground">
                            {incident.building?.name ?? "Unknown building"} •{" "}
                            {incident.locationDetail}
                          </div>
                        </TableCell>

                        <TableCell>
                          <Badge variant="outline" className="font-normal">
                            {categoryLabel}
                          </Badge>
                        </TableCell>

                        <TableCell className="text-sm text-muted-foreground">
                          {incident.routedDepartment?.name ?? "Not routed"}
                        </TableCell>

                        <TableCell className="text-sm text-muted-foreground">
                          {incident.assignedTo?.name ?? "—"}
                        </TableCell>

                        <TableCell>
                          <Badge
                            className={getStatusBadgeClass(incident.status)}
                          >
                            {String(incident.status).replace("_", " ")}
                          </Badge>
                        </TableCell>

                        <TableCell className="text-muted-foreground">
                          {format(new Date(incident.createdAt), "MMM d, yyyy")}
                        </TableCell>

                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() =>
                                  navigate(getDetailPath(incident.id))
                                }
                              >
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </DropdownMenuItem>

                              {!isTechnician && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    setAssignIncidentTarget(incident)
                                  }
                                >
                                  {incident.assignedTo ? (
                                    <RotateCcw className="mr-2 h-4 w-4" />
                                  ) : (
                                    <UserCog className="mr-2 h-4 w-4" />
                                  )}
                                  {incident.assignedTo
                                    ? "Assign / Reassign"
                                    : "Assign"}
                                </DropdownMenuItem>
                              )}

                              <DropdownMenuItem
                                onClick={() => openStatusModal(incident)}
                              >
                                <RefreshCw className="mr-2 h-4 w-4" />
                                Change Status
                              </DropdownMenuItem>

                              {!isTechnician && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    setConvertIncidentTarget(incident)
                                  }
                                >
                                  <Wrench className="mr-2 h-4 w-4" />
                                  Convert to Maintenance
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <div className="space-y-3 p-4 xl:hidden">
            {filteredIncidents.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No incidents found
              </div>
            ) : (
              filteredIncidents.map((incident, index) => {
                const firstMedia = incident.media?.[0];
                const mediaUrl = getMediaUrl(firstMedia?.url);
                const categoryLabel = getIncidentCategoryLabel(incident);

                return (
                  <motion.div
                    key={incident.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 gap-3">
                        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                          {firstMedia ? (
                            firstMedia.type === "VIDEO" ? (
                              <Video className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <img
                                src={mediaUrl}
                                alt={incident.title}
                                className="h-full w-full object-cover"
                              />
                            )
                          ) : (
                            <ImageIcon className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-foreground">
                            {incident.title}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {incident.building?.name ?? "Unknown building"} •{" "}
                            {incident.locationDetail}
                          </p>
                        </div>
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => navigate(getDetailPath(incident.id))}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>

                          {!isTechnician && (
                            <DropdownMenuItem
                              onClick={() => setAssignIncidentTarget(incident)}
                            >
                              {incident.assignedTo ? (
                                <RotateCcw className="mr-2 h-4 w-4" />
                              ) : (
                                <UserCog className="mr-2 h-4 w-4" />
                              )}
                              {incident.assignedTo
                                ? "Assign / Reassign"
                                : "Assign"}
                            </DropdownMenuItem>
                          )}

                          <DropdownMenuItem
                            onClick={() => openStatusModal(incident)}
                          >
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Change Status
                          </DropdownMenuItem>

                          {!isTechnician && (
                            <DropdownMenuItem
                              onClick={() => setConvertIncidentTarget(incident)}
                            >
                              <Wrench className="mr-2 h-4 w-4" />
                              Convert to Maintenance
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge variant="outline" className="font-normal">
                        {categoryLabel}
                      </Badge>
                      <Badge className={getStatusBadgeClass(incident.status)}>
                        {String(incident.status).replace("_", " ")}
                      </Badge>
                    </div>

                    <div className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                      <p>
                        <span className="font-medium text-foreground">
                          Department:
                        </span>{" "}
                        {incident.routedDepartment?.name ?? "Not routed"}
                      </p>
                      <p>
                        <span className="font-medium text-foreground">
                          Assigned To:
                        </span>{" "}
                        {incident.assignedTo?.name ?? "—"}
                      </p>
                      <p>
                        <span className="font-medium text-foreground">
                          Date:
                        </span>{" "}
                        {format(new Date(incident.createdAt), "MMM d, yyyy")}
                      </p>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {assignIncidentTarget && !isTechnician && (
        <AssignIncidentModal
          open={!!assignIncidentTarget}
          onOpenChange={(open) => {
            if (!open) setAssignIncidentTarget(null);
          }}
          incidentId={assignIncidentTarget.id}
          incidentTitle={assignIncidentTarget.title}
          routedDepartmentId={assignIncidentTarget.routedDepartment?.id ?? null}
          routedDepartmentName={
            assignIncidentTarget.routedDepartment?.name ?? null
          }
          currentAssigneeId={assignIncidentTarget.assignedTo?.id ?? null}
          currentAssigneeName={assignIncidentTarget.assignedTo?.name ?? null}
          mode={isAdmin ? "admin" : "supervisor"}
        />
      )}

      <ConvertIncidentToMaintenanceModal
        open={!!convertIncidentTarget}
        onOpenChange={(open) => {
          if (!open) setConvertIncidentTarget(null);
        }}
        incident={convertIncidentTarget}
      />

      <Dialog
        open={!!statusIncidentTarget}
        onOpenChange={(open) => {
          if (!open) setStatusIncidentTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Incident Status</DialogTitle>
            <DialogDescription>
              Change the status for "{statusIncidentTarget?.title}".
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select
                value={nextStatus}
                onValueChange={(value) =>
                  setNextStatus(value as IncidentStatus)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                  <SelectItem value="RESOLVED">Resolved</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Note (optional)</label>
              <Input
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Add a short status note"
              />
            </div>
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              onClick={() => setStatusIncidentTarget(null)}
              disabled={isUpdatingStatus}
            >
              Cancel
            </Button>
            <Button onClick={handleStatusUpdate} disabled={isUpdatingStatus}>
              {isUpdatingStatus ? "Updating..." : "Update Status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
