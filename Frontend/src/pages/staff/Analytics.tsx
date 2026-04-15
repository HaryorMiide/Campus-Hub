import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  BarChart3,
  Settings,
  HelpCircle,
  TrendingUp,
  Clock,
  CheckCircle,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { Card } from "@/components/ui/card";
import { ExpandableTabs, Tab } from "@/components/ui/expandable-tabs";
import { DisplayCards } from "@/components/ui/display-cards";
import { NeonMatrixLoader } from "@/components/ui/neon-matrix-loader";
import { useAnalytics } from "@/hooks/useIncidents";

const COLORS = [
  "hsl(199, 89%, 48%)",
  "hsl(38, 92%, 50%)",
  "hsl(142, 76%, 36%)",
  "hsl(0, 84%, 60%)",
  "hsl(280, 87%, 65%)",
  "hsl(217, 91%, 60%)",
  "hsl(172, 66%, 50%)",
];

const StaffAnalytics = () => {
  const navigate = useNavigate();
  const { data: analytics, isLoading, error } = useAnalytics();

  const tabs: Tab[] = [
    { title: "Dashboard", icon: LayoutDashboard, onClick: () => navigate("/staff/dashboard") },
    { title: "Analytics", icon: BarChart3 },
    { title: "", icon: LayoutDashboard, type: "separator" },
    { title: "Settings", icon: Settings },
    { title: "Support", icon: HelpCircle },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <NeonMatrixLoader size="lg" text="Loading analytics..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8 text-center">
          <p className="text-destructive mb-4">Failed to load analytics</p>
          <p className="text-muted-foreground">{error.message}</p>
        </Card>
      </div>
    );
  }

  // Generate insights from analytics
  const insights = analytics
    ? [
        {
          icon: <TrendingUp className="h-6 w-6" />,
          title: `${analytics.totalIncidents} Total Incidents`,
          description: "All-time incidents reported across the campus",
          date: "All time",
          iconClassName: "text-primary",
          titleClassName: "text-primary",
        },
        {
          icon: <CheckCircle className="h-6 w-6" />,
          title: `${analytics.resolvedThisMonth} Resolved This Month`,
          description: "Issues successfully resolved in the current month",
          date: "This month",
          iconClassName: "text-[hsl(142,76%,36%)]",
          titleClassName: "text-[hsl(142,76%,36%)]",
          className: "translate-x-8 translate-y-4",
        },
        {
          icon: <Clock className="h-6 w-6" />,
          title: `${analytics.averageResolutionTime}h Avg Resolution`,
          description: "Average time to resolve an incident",
          date: "Performance",
          iconClassName: "text-warning",
          titleClassName: "text-warning",
          className: "translate-x-16 translate-y-8",
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="container mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold gradient-text mb-2">
                Analytics
              </h1>
              <p className="text-muted-foreground">
                Insights and trends for campus incidents
              </p>
            </div>
            <ExpandableTabs tabs={tabs} onTabChange={(i) => i === 1 && null} />
          </div>

          {/* Charts Grid */}
          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            {/* Category Distribution - Pie Chart */}
            <Card className="p-6 bg-card/50 backdrop-blur-sm border-border">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Incidents by Category
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics?.categoryDistribution || []}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ category, percent }) =>
                        `${category} ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="count"
                      nameKey="category"
                    >
                      {analytics?.categoryDistribution?.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(222, 47%, 8%)",
                        border: "1px solid hsl(217, 33%, 17%)",
                        borderRadius: "8px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Status Distribution - Bar Chart */}
            <Card className="p-6 bg-card/50 backdrop-blur-sm border-border">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Incidents by Status
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics?.statusDistribution || []}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="hsl(217, 33%, 17%)"
                    />
                    <XAxis
                      dataKey="status"
                      tick={{ fill: "hsl(215, 20%, 55%)" }}
                      axisLine={{ stroke: "hsl(217, 33%, 17%)" }}
                    />
                    <YAxis
                      tick={{ fill: "hsl(215, 20%, 55%)" }}
                      axisLine={{ stroke: "hsl(217, 33%, 17%)" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(222, 47%, 8%)",
                        border: "1px solid hsl(217, 33%, 17%)",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="count" fill="hsl(199, 89%, 48%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Monthly Trend - Line Chart */}
            <Card className="p-6 bg-card/50 backdrop-blur-sm border-border lg:col-span-2">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Monthly Trend
              </h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={analytics?.monthlyTrend || []}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="hsl(217, 33%, 17%)"
                    />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: "hsl(215, 20%, 55%)" }}
                      axisLine={{ stroke: "hsl(217, 33%, 17%)" }}
                    />
                    <YAxis
                      tick={{ fill: "hsl(215, 20%, 55%)" }}
                      axisLine={{ stroke: "hsl(217, 33%, 17%)" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(222, 47%, 8%)",
                        border: "1px solid hsl(217, 33%, 17%)",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="count"
                      name="Incidents"
                      stroke="hsl(199, 89%, 48%)"
                      strokeWidth={2}
                      dot={{ fill: "hsl(199, 89%, 48%)", strokeWidth: 2 }}
                      activeDot={{ r: 8 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Insights Section */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-6">
              Key Insights
            </h2>
            <div className="flex justify-center">
              <DisplayCards cards={insights} />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default StaffAnalytics;
