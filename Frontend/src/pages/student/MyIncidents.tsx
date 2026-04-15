import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Search,
  Filter,
  Image as ImageIcon,
  Loader2,
  Video,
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
import { useMyIncidents } from "@/hooks/useIncidents";
import type { Incident, IncidentStatus } from "@/types";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

const statusOptions: { value: IncidentStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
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

const getMediaUrl = (url?: string) => {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${API_BASE_URL}${url}`;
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

const StudentMyIncidents = () => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | "ALL">(
    "ALL",
  );
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  const { data: incidents = [], isLoading, error } = useMyIncidents();

  const categoryOptions = useMemo(() => {
    const names = Array.from(
      new Set(incidents.map((incident) => getIncidentCategoryLabel(incident))),
    );
    return ["ALL", ...names];
  }, [incidents]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((incident: Incident) => {
      const buildingLabel = incident.building.code
        ? `${incident.building.name} ${incident.building.code}`
        : incident.building.name;

      const categoryLabel = getIncidentCategoryLabel(incident);

      const matchesSearch =
        !search.trim() ||
        incident.title.toLowerCase().includes(search.toLowerCase()) ||
        (incident.description || "")
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        incident.locationDetail.toLowerCase().includes(search.toLowerCase()) ||
        categoryLabel.toLowerCase().includes(search.toLowerCase()) ||
        buildingLabel.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" || incident.status === statusFilter;

      const matchesCategory =
        categoryFilter === "ALL" || categoryLabel === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [incidents, search, statusFilter, categoryFilter]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your incidents...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Card className="border-border bg-white p-8 text-center">
          <p className="mb-4 text-red-600">Failed to load incidents</p>
          <p className="text-muted-foreground">{error.message}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="container mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="mb-8">
            <h1 className="mb-2 text-2xl font-bold text-foreground">
              My Incidents
            </h1>
            <p className="text-muted-foreground">
              Track and manage your reported incidents
            </p>
          </div>

          <Card className="mb-6 border-border bg-white p-4">
            <div className="flex flex-col gap-4 md:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search incidents..."
                  className="h-10 pl-10"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="w-full md:w-48">
                <Select
                  value={statusFilter}
                  onValueChange={(value) =>
                    setStatusFilter(value as IncidentStatus | "ALL")
                  }
                >
                  <SelectTrigger className="h-10">
                    <Filter className="mr-2 h-4 w-4" />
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
              </div>

              <div className="w-full md:w-56">
                <Select
                  value={categoryFilter}
                  onValueChange={setCategoryFilter}
                >
                  <SelectTrigger className="h-10">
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
            </div>
          </Card>

          {filteredIncidents.length > 0 ? (
            <div className="space-y-3">
              {filteredIncidents.map((incident, index) => {
                const firstMedia = incident.media?.[0];
                const mediaUrl = getMediaUrl(firstMedia?.url);
                const isVideo = firstMedia?.type === "VIDEO";
                const categoryLabel = getIncidentCategoryLabel(incident);

                return (
                  <motion.div
                    key={incident.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link to={`/incidents/${incident.id}`}>
                      <Card className="group cursor-pointer overflow-hidden border-border bg-white p-4 transition-all hover:border-primary/30 hover:shadow-sm">
                        <div className="flex flex-col gap-4 md:flex-row">
                          <div className="h-24 w-full flex-shrink-0 overflow-hidden rounded-lg border border-border bg-gray-100 md:w-36">
                            {firstMedia ? (
                              isVideo ? (
                                <video
                                  src={mediaUrl}
                                  className="h-full w-full object-cover"
                                  muted
                                  playsInline
                                  preload="metadata"
                                />
                              ) : (
                                <img
                                  src={mediaUrl}
                                  alt={incident.title}
                                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                />
                              )
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <ImageIcon className="h-8 w-8 text-gray-400" />
                              </div>
                            )}
                          </div>

                          <div className="flex flex-1 flex-col gap-4 md:flex-row md:items-center">
                            <div className="flex-1">
                              <div className="mb-2 flex flex-wrap items-center gap-2">
                                <h3 className="font-medium text-foreground transition-colors group-hover:text-primary">
                                  {incident.title}
                                </h3>
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "text-xs",
                                    getStatusBadgeClass(incident.status),
                                  )}
                                >
                                  {incident.status.replace("_", " ")}
                                </Badge>
                              </div>
                              <p className="line-clamp-1 text-sm text-muted-foreground">
                                {incident.description}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                              <span className="rounded bg-gray-100 px-2 py-1 text-xs">
                                {categoryLabel}
                              </span>
                              <span className="hidden text-xs lg:inline">
                                {incident.building.code
                                  ? `${incident.building.name} (${incident.building.code})`
                                  : incident.building.name}
                                {" • "}
                                {incident.locationDetail}
                              </span>
                              <span className="text-xs">
                                {new Date(
                                  incident.createdAt,
                                ).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <Card className="border-border bg-white p-12 text-center">
              <p className="mb-4 text-muted-foreground">No incidents found</p>
              <Link
                to="/student/new"
                className="font-medium text-primary hover:underline"
              >
                Report your first incident
              </Link>
            </Card>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default StudentMyIncidents;
