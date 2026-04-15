const express = require("express");
const router = express.Router();

const {
  getSupervisorDashboard,
  getTechnicianDashboard,
} = require("../controllers/dashboard.controller");

const {
  authMiddleware,
  requireRole,
} = require("../middleware/auth.middleware");

router.get(
  "/supervisor",
  authMiddleware,
  requireRole("SUPERVISOR"),
  getSupervisorDashboard,
);

router.get(
  "/technician",
  authMiddleware,
  requireRole("TECHNICIAN"),
  getTechnicianDashboard,
);

module.exports = router;
