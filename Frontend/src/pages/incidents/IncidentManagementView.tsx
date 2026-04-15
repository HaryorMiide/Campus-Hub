import React, { useMemo, useState } from "react";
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
import { AssignIncidentModal } from "@/components/admin/AssignIncidentModal";
import { ConvertIncidentToMaintenanceModal } from "@/components/maintenance/ConvertIncidentToMaintenanceModal";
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

type QuickFilter = "ALL" | "UNASSIGNED" | "ASSIGNED" | "RESOLVED_CLOSED";

interface IncidentManagementViewProps {
  role: "admin" | "supervisor" | "technician";
  title: string;
  incidents: Incident[];
  isLoading: boolean;
  isFetching: boolean;
  onRefresh: () => void;
  onUpdateStatus: (
    incidentId: string,
    data: { status: IncidentStatus; note?: string },
  ) => Promise<void>;
}

export function IncidentManagementView({
  role,
  title,
  incidents,
  isLoading,
  isFetching,
  onRefresh,
  onUpdateStatus,
}: IncidentManagementViewProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get("q") || "";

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
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const isAdmin = role === "admin";
  const isSupervisor = role === "supervisor";
  const isTechnician = role === "technician";

  const categoryOptions = useMemo(() => {
    const names = Array.from(
      new Set(
        incidents.map((incident) => incident.category?.name).filter(Boolean),
      ),
    );
    return ["ALL", ...names];
  }, [incidents]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((incident) => {
      const searchValue = search.trim().toLowerCase();

      const matchesSearch =
        !searchValue ||
        incident.title?.toLowerCase().includes(searchValue) ||
        incident.description?.toLowerCase().includes(searchValue) ||
        incident.category?.name?.toLowerCase().includes(searchValue) ||
        incident.building?.name?.toLowerCase().includes(searchValue) ||
        incident.locationDetail?.toLowerCase().includes(searchValue) ||
        incident.routedDepartment?.name?.toLowerCase().includes(searchValue) ||
        incident.assignedTo?.name?.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "ALL" || incident.status === statusFilter;

      const matchesCategory =
        categoryFilter === "ALL" || incident.category?.name === categoryFilter;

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
      setIsUpdatingStatus(true);

      await onUpdateStatus(statusIncidentTarget.id, {
        status: nextStatus,
        note: statusNote.trim() || undefined,
      });

      toast.success("Incident status updated successfully");
      setStatusIncidentTarget(null);
      setStatusNote("");
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to update status";
      toast.error(message);
    } finally {
      setIsUpdatingStatus(false);
    }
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
          <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          <p className="text-muted-foreground">Incident management workspace</p>
        </div>

        <Button
          variant="outline"
          onClick={onRefresh}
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
        >
          All
        </Button>
        <Button
          variant={quickFilter === "UNASSIGNED" ? "default" : "outline"}
          onClick={() => setQuickFilter("UNASSIGNED")}
        >
          Unassigned
        </Button>
        <Button
          variant={quickFilter === "ASSIGNED" ? "default" : "outline"}
          onClick={() => setQuickFilter("ASSIGNED")}
        >
          Assigned
        </Button>
        <Button
          variant={quickFilter === "RESOLVED_CLOSED" ? "default" : "outline"}
          onClick={() => setQuickFilter("RESOLVED_CLOSED")}
        >
          Resolved / Closed
        </Button>
      </div>

      <Card className="border-border bg-card">
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 sm:flex-row">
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
              <SelectTrigger className="w-full bg-background sm:w-44">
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
              <SelectTrigger className="w-full bg-background sm:w-52">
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
                <TableHead className="text-muted-foreground">Status</TableHead>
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
                          {incident.category?.name ?? "Uncategorized"}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-sm text-muted-foreground">
                        {incident.routedDepartment?.name ?? "Not routed"}
                      </TableCell>

                      <TableCell className="text-sm text-muted-foreground">
                        {incident.assignedTo?.name ?? "—"}
                      </TableCell>

                      <TableCell>
                        <Badge className={getStatusBadgeClass(incident.status)}>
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

          <DialogFooter>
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
