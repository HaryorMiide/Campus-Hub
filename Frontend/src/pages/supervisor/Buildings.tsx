import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Search, Building2, AlertTriangle, Wrench } from "lucide-react";
import { useSupervisorBuildings } from "@/hooks/useIncidents";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Building } from "@/types";

export default function SupervisorBuildings() {
  const { data: buildings = [], isLoading } = useSupervisorBuildings();
  const [query, setQuery] = useState("");

  const filteredBuildings = useMemo(() => {
    const value = query.trim().toLowerCase();

    if (!value) return buildings;

    return buildings.filter((building: Building) => {
      return (
        building.name.toLowerCase().includes(value) ||
        (building.code ?? "").toLowerCase().includes(value) ||
        (building.description ?? "").toLowerCase().includes(value)
      );
    });
  }, [buildings, query]);

  const activeBuildingsCount = useMemo(
    () => buildings.filter((b) => b.isActive !== false).length,
    [buildings],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
          Buildings
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Read-only building directory for your department workspace
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="border-border bg-white">
          <CardContent className="flex items-center justify-between p-5 sm:p-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Buildings</p>
              <p className="text-3xl font-bold text-foreground">
                {buildings.length}
              </p>
            </div>
            <div className="rounded-xl bg-primary/10 p-3">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-white">
          <CardContent className="flex items-center justify-between p-5 sm:p-6">
            <div>
              <p className="text-sm text-muted-foreground">Active Buildings</p>
              <p className="text-3xl font-bold text-foreground">
                {activeBuildingsCount}
              </p>
            </div>
            <div className="rounded-xl bg-green-50 p-3">
              <Building2 className="h-6 w-6 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border bg-white">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search buildings..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-white">
        <CardContent className="p-0">
          <div className="hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Building Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Incidents</TableHead>
                  <TableHead>Maintenance</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="py-8 text-center text-muted-foreground"
                    >
                      Loading buildings...
                    </TableCell>
                  </TableRow>
                ) : filteredBuildings.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No buildings found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBuildings.map((building) => (
                    <TableRow key={building.id}>
                      <TableCell className="font-medium">
                        {building.name}
                      </TableCell>

                      <TableCell>
                        <span className="rounded bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">
                          {building.code || "—"}
                        </span>
                      </TableCell>

                      <TableCell className="max-w-[220px] truncate text-sm text-muted-foreground">
                        {building.description || "—"}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            building.isActive === false
                              ? "border-red-200 bg-red-50 text-red-700"
                              : "border-green-200 bg-green-50 text-green-700"
                          }
                        >
                          {building.isActive === false ? "Inactive" : "Active"}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <AlertTriangle className="h-4 w-4" />
                          {building.incidentsCount ?? 0}
                        </span>
                      </TableCell>

                      <TableCell>
                        <span className="inline-flex items-center gap-1 text-blue-700">
                          <Wrench className="h-4 w-4" />
                          {building.maintenanceCount ?? 0}
                        </span>
                      </TableCell>

                      <TableCell className="text-sm text-muted-foreground">
                        {building.createdAt
                          ? format(new Date(building.createdAt), "MMM d, yyyy")
                          : "—"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="space-y-3 p-4 lg:hidden">
            {isLoading ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                Loading buildings...
              </div>
            ) : filteredBuildings.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No buildings found
              </div>
            ) : (
              filteredBuildings.map((building, index) => (
                <motion.div
                  key={building.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="rounded-xl border border-border bg-background p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-foreground">
                          {building.name}
                        </p>
                        <span className="rounded bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">
                          {building.code || "—"}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-muted-foreground">
                        {building.description || "No description"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge
                      variant="outline"
                      className={
                        building.isActive === false
                          ? "border-red-200 bg-red-50 text-red-700"
                          : "border-green-200 bg-green-50 text-green-700"
                      }
                    >
                      {building.isActive === false ? "Inactive" : "Active"}
                    </Badge>
                  </div>

                  <div className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                    <p className="inline-flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <span>
                        <span className="font-medium text-foreground">
                          Incidents:
                        </span>{" "}
                        {building.incidentsCount ?? 0}
                      </span>
                    </p>

                    <p className="inline-flex items-center gap-2">
                      <Wrench className="h-4 w-4 text-blue-600" />
                      <span>
                        <span className="font-medium text-foreground">
                          Maintenance:
                        </span>{" "}
                        {building.maintenanceCount ?? 0}
                      </span>
                    </p>

                    <p className="sm:col-span-2">
                      <span className="font-medium text-foreground">
                        Created:
                      </span>{" "}
                      {building.createdAt
                        ? format(new Date(building.createdAt), "MMM d, yyyy")
                        : "—"}
                    </p>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
