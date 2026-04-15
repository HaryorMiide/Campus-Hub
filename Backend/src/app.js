const express = require("express");
const cors = require("cors");
const path = require("path");

const authRoutes = require("./routes/auth.routes");
const incidentRoutes = require("./routes/incident.routes");
const categoryRoutes = require("./routes/category.routes");
const buildingRoutes = require("./routes/building.routes");
const adminRoutes = require("./routes/admin.routes");
const staffOnboardingRoutes = require("./routes/staffOnboarding.routes");
const departmentRoutes = require("./routes/department.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const maintenanceRoutes = require("./routes/maintenance.routes");
const studentRoutes = require("./routes/student.routes");
const hotspotRoutes = require("./routes/hotspot.routes");
const notificationRoutes = require("./routes/notification.routes");
const userRoutes = require("./routes/user.routes");
const supervisorRoutes = require("./routes/supervisor.routes");

const app = express();

// CORS (adjust origin when you deploy)
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  }),
);

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/buildings", buildingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/staff/onboarding", staffOnboardingRoutes);
app.use("/api/admin/departments", departmentRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/hotspots", hotspotRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/users", userRoutes);
app.use("/api/supervisor", supervisorRoutes);

// Health
app.get("/api/health", (req, res) => res.json({ ok: true }));

module.exports = app;
