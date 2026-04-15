import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import {
  AlertTriangle,
  Wrench,
  CheckCircle,
  Clock,
  ArrowRight,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { NeonMatrixLoader } from "@/components/ui/neon-matrix-loader";
import type { AdminDashboardData } from "@/types";

const getStatusBadgeClass = (status: string) => {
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
      return "bg-gray-100 text-gray-600";
  }
};

const getActivityIcon = (type: string) => {
  switch (type) {
    case "INCIDENT_CREATED":
      return <AlertTriangle className="h-4 w-4 text-amber-500" />;
    case "INCIDENT_STATUS_CHANGED":
      return <TrendingUp className="h-4 w-4 text-primary" />;
    case "INCIDENT_ASSIGNED":
      return <Wrench className="h-4 w-4 text-blue-500" />;
    case "MAINTENANCE_SCHEDULED":
    case "MAINTENANCE_CREATED":
    case "MAINTENANCE_UPDATED":
      return <Clock className="h-4 w-4 text-gray-500" />;
    case "INCIDENT_RESOLVED":
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case "INCIDENT_CLOSED":
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    default:
      return <AlertTriangle className="h-4 w-4 text-gray-400" />;
  }
};

interface RoleDashboardViewProps {
  title: string;
  subtitle: string;
  incidentsHref: string;
  data?: AdminDashboardData;
  isLoading: boolean;
  error?: Error | null;
}

export function RoleDashboardView({
  title,
  subtitle,
  incidentsHref,
  data,
  isLoading,
  error,
}: RoleDashboardViewProps) {
  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <NeonMatrixLoader size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
        {error?.message || "Failed to load dashboard data"}
      </div>
    );
  }

  const kpiCards = [
    {
      title: "Open Incidents",
      value: data.summary.openIncidents,
      icon: AlertTriangle,
      trend: "Live count",
      trendUp: true,
      color: "text-amber-600",
      bgColor: "bg-amber-50",
    },
    {
      title: "Pending Maintenance",
      value: data.summary.pendingMaintenance,
      icon: Wrench,
      trend: "Current total",
      trendUp: false,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      title: "Resolved This Week",
      value: data.summary.resolvedThisWeek,
      icon: CheckCircle,
      trend: "This week",
      trendUp: true,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      title: "Avg Resolution Time",
      value: `${data.summary.avgResolutionTimeHours}h`,
      icon: Clock,
      trend: "Average resolution",
      trendUp: false,
      color: "text-primary",
      bgColor: "bg-primary/5",
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((kpi, index) => {
          const Icon = kpi.icon;

          return (
            <motion.div
              key={kpi.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
            >
              <Card className="border-border bg-white">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-muted-foreground">
                        {kpi.title}
                      </p>
                      <p className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">
                        {kpi.value}
                      </p>
                      <div className="mt-2 flex items-center gap-1 text-xs">
                        {kpi.trendUp ? (
                          <TrendingUp className="h-3 w-3 text-green-600" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-gray-500" />
                        )}
                        <span className="text-muted-foreground">
                          {kpi.trend}
                        </span>
                      </div>
                    </div>

                    <div className={`rounded-lg p-2.5 sm:p-3 ${kpi.bgColor}`}>
                      <Icon className={`h-5 w-5 ${kpi.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="xl:col-span-2"
        >
          <Card className="border-border bg-white">
            <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <CardTitle className="text-lg">Recent Reports</CardTitle>
                <CardDescription>
                  Latest incident reports in your workspace
                </CardDescription>
              </div>

              <Link to={incidentsHref} className="self-start">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1 px-0 text-primary sm:px-3"
                >
                  View All
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardHeader>

            <CardContent className="p-0">
              <div className="hidden md:block">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                          Title
                        </th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                          Category
                        </th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                          Date
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {data.recentReports.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="py-8 text-center text-muted-foreground"
                          >
                            No recent reports
                          </td>
                        </tr>
                      ) : (
                        data.recentReports.map((incident) => (
                          <tr
                            key={incident.id}
                            className="border-b border-border hover:bg-gray-50"
                          >
                            <td className="px-6 py-4 font-medium text-foreground">
                              {incident.title}
                            </td>
                            <td className="px-6 py-4">
                              <Badge
                                variant="outline"
                                className="bg-gray-50 font-normal"
                              >
                                {incident.categoryName || "Unknown"}
                              </Badge>
                            </td>
                            <td className="px-6 py-4">
                              <Badge
                                variant="outline"
                                className={getStatusBadgeClass(incident.status)}
                              >
                                {String(incident.status).replace("_", " ")}
                              </Badge>
                            </td>
                            <td className="px-6 py-4 text-sm text-muted-foreground">
                              {format(
                                new Date(incident.createdAt),
                                "MMM d, yyyy",
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-3 p-4 md:hidden">
                {data.recentReports.length === 0 ? (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    No recent reports
                  </div>
                ) : (
                  data.recentReports.map((incident) => (
                    <div
                      key={incident.id}
                      className="rounded-xl border border-border bg-background p-4"
                    >
                      <div className="mb-2 flex items-start justify-between gap-3">
                        <p className="font-medium text-foreground">
                          {incident.title}
                        </p>
                        <span className="whitespace-nowrap text-xs text-muted-foreground">
                          {format(new Date(incident.createdAt), "MMM d")}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Badge
                          variant="outline"
                          className="bg-gray-50 font-normal"
                        >
                          {incident.categoryName || "Unknown"}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={getStatusBadgeClass(incident.status)}
                        >
                          {String(incident.status).replace("_", " ")}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <Card className="h-full border-border bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Recent Activity</CardTitle>
              <CardDescription>
                Latest actions in your workspace
              </CardDescription>
            </CardHeader>

            <CardContent className="p-0">
              <ScrollArea className="h-[320px] sm:h-[380px] px-4 sm:px-6">
                <div className="space-y-4 py-4">
                  {data.recentActivity.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No recent activity
                    </p>
                  ) : (
                    data.recentActivity.map((activity, index) => (
                      <div
                        key={`${activity.type}-${activity.createdAt}-${index}`}
                        className="flex gap-3"
                      >
                        <div className="mt-1 flex-shrink-0">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">
                            {getActivityIcon(activity.type)}
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm text-foreground">
                            {activity.message}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <Avatar className="h-4 w-4">
                              <AvatarFallback className="bg-primary text-[10px] text-white">
                                {activity.actorName?.charAt(0) || "U"}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs text-muted-foreground">
                              {activity.actorName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              •
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(activity.createdAt), "h:mm a")}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
