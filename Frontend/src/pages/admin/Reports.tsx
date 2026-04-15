import React from "react";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { CheckCircle, Clock, AlertTriangle, Loader2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useAnalytics } from "@/hooks/useIncidents";

const CHART_COLORS = {
  primary: "#B5122B",
  secondary: "#E5E7EB",
  accent1: "#3B82F6",
  accent2: "#10B981",
  accent3: "#F59E0B",
  accent4: "#8B5CF6",
  accent5: "#EC4899",
};

const CATEGORY_COLORS = [
  CHART_COLORS.primary,
  CHART_COLORS.accent1,
  CHART_COLORS.accent2,
  CHART_COLORS.accent3,
  CHART_COLORS.accent4,
  CHART_COLORS.accent5,
];

const STATUS_COLORS: Record<string, string> = {
  PENDING: CHART_COLORS.accent3,
  IN_PROGRESS: CHART_COLORS.accent1,
  RESOLVED: CHART_COLORS.accent2,
  CLOSED: CHART_COLORS.secondary,
};

export default function AdminReports() {
  const { data: analytics, isLoading, error } = useAnalytics();

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <Card className="border-border bg-white">
        <CardContent className="p-8 text-center text-muted-foreground">
          Failed to load analytics data
        </CardContent>
      </Card>
    );
  }

  const kpiCards = [
    {
      title: "Total Incidents",
      value: analytics.summary.totalIncidents,
      icon: AlertTriangle,
      color: "text-amber-600",
      bgColor: "bg-amber-50",
    },
    {
      title: "Resolved This Month",
      value: analytics.summary.resolvedThisMonth,
      icon: CheckCircle,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      title: "Avg Resolution Time",
      value: `${analytics.summary.avgResolutionTimeHours}h`,
      icon: Clock,
      color: "text-primary",
      bgColor: "bg-primary/5",
    },
  ];

  const categoryChartData = analytics.incidentsByCategory.map((item) => ({
    name: item.name,
    count: item.count,
  }));

  const monthlyTrendData = analytics.monthlyTrends.map((item) => ({
    month: item.month,
    count: item.count,
  }));

  const resolutionTrendData = analytics.resolutionTimeTrend.map((item) => ({
    month: item.month,
    avgHours: item.avgHours,
  }));

  const locationData = analytics.incidentsByLocation.map((item) => ({
    name: item.name,
    count: item.count,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Reports & Analytics
        </h1>
        <p className="text-muted-foreground">
          Insights and trends from campus incident data
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {kpiCards.map((kpi, index) => {
          const Icon = kpi.icon;

          return (
            <motion.div
              key={kpi.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="border-border bg-white">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        {kpi.title}
                      </p>
                      <p className="mt-1 text-3xl font-bold text-foreground">
                        {kpi.value}
                      </p>
                    </div>
                    <div className={`rounded-lg p-3 ${kpi.bgColor}`}>
                      <Icon className={`h-5 w-5 ${kpi.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="border-border bg-white">
            <CardHeader>
              <CardTitle className="text-lg">Monthly Trends</CardTitle>
              <CardDescription>Incidents reported per month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyTrendData}>
                    <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: "#6b7280", fontSize: 12 }}
                      axisLine={{ stroke: "#e5e7eb" }}
                    />
                    <YAxis
                      tick={{ fill: "#6b7280", fontSize: 12 }}
                      axisLine={{ stroke: "#e5e7eb" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      fill={CHART_COLORS.primary}
                      radius={[4, 4, 0, 0]}
                      name="Incidents"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="border-border bg-white">
            <CardHeader>
              <CardTitle className="text-lg">Incidents by Category</CardTitle>
              <CardDescription>Distribution across categories</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="count"
                      nameKey="name"
                      label={({ name, percent }) =>
                        `${name} (${(percent * 100).toFixed(0)}%)`
                      }
                      labelLine={{ stroke: "#6b7280" }}
                    >
                      {categoryChartData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="border-border bg-white">
            <CardHeader>
              <CardTitle className="text-lg">Resolution Time Trend</CardTitle>
              <CardDescription>
                Average hours to resolve incidents
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={resolutionTrendData}>
                    <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: "#6b7280", fontSize: 12 }}
                      axisLine={{ stroke: "#e5e7eb" }}
                    />
                    <YAxis
                      tick={{ fill: "#6b7280", fontSize: 12 }}
                      axisLine={{ stroke: "#e5e7eb" }}
                      label={{
                        value: "Hours",
                        angle: -90,
                        position: "insideLeft",
                        fill: "#6b7280",
                        fontSize: 12,
                      }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
                      }}
                      formatter={(value: number) => [
                        `${value.toFixed(1)} hrs`,
                        "Avg Resolution",
                      ]}
                    />
                    <Line
                      type="monotone"
                      dataKey="avgHours"
                      stroke={CHART_COLORS.accent2}
                      strokeWidth={2}
                      dot={{ fill: CHART_COLORS.accent2, strokeWidth: 2 }}
                      name="Avg Hours"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="border-border bg-white">
            <CardHeader>
              <CardTitle className="text-lg">Incidents by Location</CardTitle>
              <CardDescription>Top incident hotspots on campus</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={locationData} layout="vertical">
                    <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      tick={{ fill: "#6b7280", fontSize: 12 }}
                      axisLine={{ stroke: "#e5e7eb" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={{ fill: "#6b7280", fontSize: 12 }}
                      axisLine={{ stroke: "#e5e7eb" }}
                      width={100}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      fill={CHART_COLORS.accent1}
                      radius={[0, 4, 4, 0]}
                      name="Incidents"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
      >
        <Card className="border-border bg-white">
          <CardHeader>
            <CardTitle className="text-lg">Status Distribution</CardTitle>
            <CardDescription>
              Current status breakdown of all incidents
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {analytics.statusDistribution.map((item) => (
                <div
                  key={item.status}
                  className="rounded-lg border border-border p-4 text-center"
                  style={{
                    backgroundColor: `${STATUS_COLORS[item.status] || CHART_COLORS.secondary}10`,
                  }}
                >
                  <p
                    className="text-3xl font-bold"
                    style={{
                      color:
                        STATUS_COLORS[item.status] || CHART_COLORS.secondary,
                    }}
                  >
                    {item.count}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {item.status.replace("_", " ")}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
