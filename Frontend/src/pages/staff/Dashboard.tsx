import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  BarChart3,
  Settings,
  HelpCircle,
  Search,
  Filter,
  UserPlus,
  RefreshCw,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ExpandableTabs, Tab } from "@/components/ui/expandable-tabs";
import { NeonMatrixLoader } from "@/components/ui/neon-matrix-loader";
import {
  useIncidents,
  useAssignToMe,
  useUpdateStatus,
} from "@/hooks/useIncidents";
import type { IncidentStatus, IncidentCategory, Incident } from "@/types";
import { cn } from "@/lib/utils";

const statusOptions: { value: IncidentStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
];

const categoryOptions: { value: IncidentCategory | "ALL"; label: string }[] = [
  { value: "ALL", label: "All Categories" },
  { value: "ELECTRICAL", label: "Electrical" },
  { value: "PLUMBING", label: "Plumbing" },
  { value: "HVAC", label: "HVAC" },
  { value: "STRUCTURAL", label: "Structural" },
  { value: "SAFETY", label: "Safety" },
  { value: "CLEANING", label: "Cleaning" },
  { value: "OTHER", label: "Other" },
];

const newStatusOptions: IncidentStatus[] = [
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
];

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

const StaffDashboard = () => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<{
    status?: IncidentStatus;
    category?: IncidentCategory;
    q?: string;
  }>({});

  const { data: incidents, isLoading, error } = useIncidents(filters);
  const assignToMe = useAssignToMe();
  const updateStatus = useUpdateStatus();

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [newStatus, setNewStatus] = useState<IncidentStatus>("IN_PROGRESS");
  const [statusNote, setStatusNote] = useState("");

  const tabs: Tab[] = [
    { title: "Dashboard", icon: LayoutDashboard },
    { title: "Analytics", icon: BarChart3, onClick: () => navigate("/staff/analytics") },
    { title: "", icon: LayoutDashboard, type: "separator" },
    { title: "Settings", icon: Settings },
    { title: "Support", icon: HelpCircle },
  ];

  const handleAssignToMe = (incidentId: string) => {
    assignToMe.mutate(incidentId);
  };

  const openStatusModal = (incident: Incident) => {
    setSelectedIncident(incident);
    setNewStatus(incident.status === "PENDING" ? "IN_PROGRESS" : "RESOLVED");
    setStatusNote("");
    setStatusModalOpen(true);
  };

  const handleUpdateStatus = () => {
    if (selectedIncident) {
      updateStatus.mutate(
        {
          incidentId: selectedIncident.id,
          data: { status: newStatus, note: statusNote || undefined },
        },
        {
          onSuccess: () => {
            setStatusModalOpen(false);
            setSelectedIncident(null);
          },
        }
      );
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <NeonMatrixLoader size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="container mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Header with Expandable Tabs */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold gradient-text mb-2">
                Staff Dashboard
              </h1>
              <p className="text-muted-foreground">
                Manage and resolve campus incidents
              </p>
            </div>
            <ExpandableTabs tabs={tabs} />
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: "Total", value: incidents?.length || 0, color: "text-foreground" },
              {
                label: "Pending",
                value: incidents?.filter((i) => i.status === "PENDING").length || 0,
                color: "text-warning",
              },
              {
                label: "In Progress",
                value: incidents?.filter((i) => i.status === "IN_PROGRESS").length || 0,
                color: "text-primary",
              },
              {
                label: "Resolved",
                value: incidents?.filter((i) => i.status === "RESOLVED").length || 0,
                color: "text-[hsl(142,76%,36%)]",
              },
            ].map((stat) => (
              <Card
                key={stat.label}
                className="p-4 bg-card/50 backdrop-blur-sm border-border text-center"
              >
                <p className={cn("text-3xl font-bold", stat.color)}>{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </Card>
            ))}
          </div>

          {/* Filters */}
          <Card className="p-4 mb-6 bg-card/50 backdrop-blur-sm border-border">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search incidents..."
                  className="pl-10 bg-background/50 border-border"
                  value={filters.q || ""}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, q: e.target.value || undefined }))
                  }
                />
              </div>

              <Select
                value={filters.status || "ALL"}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    status: value === "ALL" ? undefined : (value as IncidentStatus),
                  }))
                }
              >
                <SelectTrigger className="w-full md:w-48 bg-background/50 border-border">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.category || "ALL"}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    category: value === "ALL" ? undefined : (value as IncidentCategory),
                  }))
                }
              >
                <SelectTrigger className="w-full md:w-48 bg-background/50 border-border">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {categoryOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </Card>

          {/* Incidents Table */}
          {incidents && incidents.length > 0 ? (
            <Card className="overflow-hidden bg-card/50 backdrop-blur-sm border-border">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                        Title
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                        Category
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                        Location
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                        Reporter
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                        Assigned
                      </th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {incidents.map((incident) => (
                      <motion.tr
                        key={incident.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="border-b border-border hover:bg-muted/20 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <span className="font-medium text-foreground">
                            {incident.title}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="secondary" className="text-xs">
                            {incident.category}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs",
                              getStatusBadgeClass(incident.status)
                            )}
                          >
                            {incident.status.replace("_", " ")}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {incident.locationText}
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {incident.reporterName || "-"}
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {incident.assignedToName || "-"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            {!incident.assignedToId && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleAssignToMe(incident.id)}
                                disabled={assignToMe.isPending}
                              >
                                <UserPlus className="h-3 w-3 mr-1" />
                                Assign
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => openStatusModal(incident)}
                              disabled={incident.status === "CLOSED"}
                            >
                              <RefreshCw className="h-3 w-3 mr-1" />
                              Status
                            </Button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <Card className="p-12 text-center bg-card/50 backdrop-blur-sm border-border">
              <p className="text-muted-foreground">No incidents found</p>
            </Card>
          )}
        </motion.div>

        {/* Status Update Modal */}
        <Dialog open={statusModalOpen} onOpenChange={setStatusModalOpen}>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle>Update Status</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>New Status</Label>
                <Select
                  value={newStatus}
                  onValueChange={(value: IncidentStatus) => setNewStatus(value)}
                >
                  <SelectTrigger className="bg-background/50 border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {newStatusOptions.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status.replace("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Note (optional)</Label>
                <Textarea
                  placeholder="Add a note about this status change..."
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  className="bg-background/50 border-border"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setStatusModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpdateStatus}
                disabled={updateStatus.isPending}
              >
                {updateStatus.isPending ? (
                  <NeonMatrixLoader size="sm" text="" />
                ) : (
                  "Update"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default StaffDashboard;
