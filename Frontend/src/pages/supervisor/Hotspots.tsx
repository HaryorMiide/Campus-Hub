import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { AlertTriangle, Building2, MapPin, Search, Wrench } from "lucide-react";
import { useSupervisorHotspots } from "@/hooks/useIncidents";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function SupervisorHotspots() {
  const navigate = useNavigate();
  const { data, isLoading } = useSupervisorHotspots();
  const [searchQuery, setSearchQuery] = useState("");

  const summary = data?.summary;
  const hotspots = data?.hotspots ?? [];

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

  const handleOpenHotspot = (buildingId: string) => {
    navigate(`/supervisor/hotspots/${buildingId}`);
  };

  if (isLoading) {
    return <div className="p-6 text-muted-foreground">Loading hotspots...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Hotspots</h1>
        <p className="text-muted-foreground">
          Department-scoped building activity across incidents and maintenance
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border bg-white">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Buildings</p>
              <p className="text-3xl font-bold text-foreground">
                {summary?.totalBuildings ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-primary/10 p-3">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-white">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Incidents</p>
              <p className="text-3xl font-bold text-foreground">
                {summary?.totalIncidents ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3">
              <AlertTriangle className="h-6 w-6 text-amber-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-white">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">
                Total Maintenance Tasks
              </p>
              <p className="text-3xl font-bold text-foreground">
                {summary?.totalMaintenanceTasks ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3">
              <Wrench className="h-6 w-6 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border bg-white">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by building name, code, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {filteredHotspots.length === 0 ? (
        <Card className="border-border bg-white">
          <CardContent className="p-8 text-center text-muted-foreground">
            No hotspots found
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredHotspots.map((item, index) => (
            <motion.button
              key={item.buildingId}
              type="button"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              onClick={() => handleOpenHotspot(item.buildingId)}
              className="text-left"
            >
              <Card className="h-full border-border bg-white transition hover:border-primary/40 hover:shadow-sm">
                <CardContent className="space-y-4 p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-primary/10 p-3">
                        <MapPin className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-foreground">
                          {item.buildingName}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {item.buildingCode || "No code"}
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full border border-border bg-muted/30 px-3 py-1 text-xs font-medium text-foreground">
                      {item.incidentCount + item.maintenanceCount} total
                    </span>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    {item.description || "No description available"}
                  </p>

                  <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      {item.incidentCount} incidents
                    </span>
                    <span className="flex items-center gap-1">
                      <Wrench className="h-4 w-4 text-blue-600" />
                      {item.maintenanceCount} tasks
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Added{" "}
                    {item.createdAt
                      ? format(new Date(item.createdAt), "MMM d, yyyy")
                      : "—"}
                  </p>
                </CardContent>
              </Card>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}
