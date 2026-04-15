import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { MapPin, AlertTriangle, Wrench, Building2, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";

interface HotspotSummary {
  totalBuildings: number;
  totalIncidents: number;
  totalMaintenanceTasks: number;
}

interface HotspotItem {
  buildingId: string;
  buildingName: string;
  buildingCode?: string | null;
  description?: string | null;
  incidentCount: number;
  maintenanceCount: number;
  createdAt?: string;
}

interface HotspotsApiResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    summary: HotspotSummary;
    hotspots: HotspotItem[];
  };
}

export default function AdminHotspots() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState<HotspotSummary>({
    totalBuildings: 0,
    totalIncidents: 0,
    totalMaintenanceTasks: 0,
  });
  const [hotspots, setHotspots] = useState<HotspotItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchHotspots = async () => {
      try {
        setIsLoading(true);

        const response = await api.get<HotspotsApiResponse>("/hotspots");

        setSummary(
          response.data?.summary ?? {
            totalBuildings: 0,
            totalIncidents: 0,
            totalMaintenanceTasks: 0,
          },
        );

        setHotspots(response.data?.hotspots ?? []);
      } catch (error) {
        console.error("Failed to fetch hotspots:", error);
        setSummary({
          totalBuildings: 0,
          totalIncidents: 0,
          totalMaintenanceTasks: 0,
        });
        setHotspots([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchHotspots();
  }, []);

  const filteredHotspots = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return hotspots;

    return hotspots.filter((item) => {
      return (
        item.buildingName.toLowerCase().includes(query) ||
        (item.buildingCode ?? "").toLowerCase().includes(query) ||
        (item.description ?? "").toLowerCase().includes(query)
      );
    });
  }, [hotspots, searchQuery]);

  const sortedHotspots = useMemo(() => {
    return [...filteredHotspots].sort((a, b) => {
      const aTotal = a.incidentCount + a.maintenanceCount;
      const bTotal = b.incidentCount + b.maintenanceCount;
      return bTotal - aTotal;
    });
  }, [filteredHotspots]);

  const handleOpenHotspot = (buildingId: string) => {
    navigate(`/admin/hotspots/${buildingId}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Campus Hotspots</h1>
        <p className="text-muted-foreground">
          Monitor building-level activity across incidents and maintenance tasks
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="bg-card border-border">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Buildings
                  </p>
                  <p className="text-3xl font-bold text-foreground">
                    {summary.totalBuildings}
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
          <Card className="bg-card border-border">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Incidents
                  </p>
                  <p className="text-3xl font-bold text-foreground">
                    {summary.totalIncidents}
                  </p>
                </div>
                <div className="rounded-xl bg-warning/10 p-3">
                  <AlertTriangle className="h-6 w-6 text-warning" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-card border-border">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Total Maintenance Tasks
                  </p>
                  <p className="text-3xl font-bold text-foreground">
                    {summary.totalMaintenanceTasks}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-500/10 p-3">
                  <Wrench className="h-6 w-6 text-amber-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by building name, code, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-background"
            />
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="bg-card border-border">
              <CardContent className="p-6">
                <div className="animate-pulse space-y-4">
                  <div className="h-5 w-2/3 rounded bg-muted" />
                  <div className="h-4 w-1/3 rounded bg-muted" />
                  <div className="h-4 w-full rounded bg-muted" />
                  <div className="flex gap-3">
                    <div className="h-4 w-20 rounded bg-muted" />
                    <div className="h-4 w-20 rounded bg-muted" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : sortedHotspots.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="p-8 text-center text-muted-foreground">
            No hotspot data found
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sortedHotspots.map((item, index) => {
            const totalActivity = item.incidentCount + item.maintenanceCount;

            return (
              <motion.div
                key={item.buildingId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card
                  onClick={() => handleOpenHotspot(item.buildingId)}
                  className="group cursor-pointer bg-card border-border transition-all duration-200 hover:border-primary/30 hover:shadow-sm"
                >
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="rounded-xl bg-primary/10 p-3">
                        <MapPin className="h-6 w-6 text-primary" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="truncate font-semibold text-foreground transition-colors group-hover:text-primary">
                              {item.buildingName}
                            </h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {item.buildingCode || "No code"}
                            </p>
                          </div>

                          <Badge variant="outline" className="shrink-0">
                            {totalActivity} total
                          </Badge>
                        </div>

                        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                          {item.description || "No description available"}
                        </p>

                        <div className="mt-4 flex items-center gap-4">
                          <div className="flex items-center gap-1">
                            <AlertTriangle className="h-4 w-4 text-warning" />
                            <span className="text-sm text-muted-foreground">
                              {item.incidentCount} incidents
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <Wrench className="h-4 w-4 text-amber-500" />
                            <span className="text-sm text-muted-foreground">
                              {item.maintenanceCount} tasks
                            </span>
                          </div>
                        </div>

                        {item.createdAt && (
                          <p className="mt-4 text-xs text-muted-foreground">
                            Added{" "}
                            {format(new Date(item.createdAt), "MMM d, yyyy")}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
