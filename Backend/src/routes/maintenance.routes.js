const express = require("express");
const router = express.Router();

const {
  createMaintenance,
  convertIncidentToMaintenance,
  getMaintenances,
  getMaintenanceById,
  updateMaintenance,
} = require("../controllers/maintenance.controller");

const {
  authMiddleware,
  requireRole,
} = require("../middleware/auth.middleware");

router.post(
  "/",
  authMiddleware,
  requireRole("ADMIN", "SUPERVISOR"),
  createMaintenance,
);

router.post(
  "/from-incident/:id",
  authMiddleware,
  requireRole("ADMIN", "SUPERVISOR"),
  convertIncidentToMaintenance,
);

router.get(
  "/",
  authMiddleware,
  requireRole("ADMIN", "SUPERVISOR", "TECHNICIAN"),
  getMaintenances,
);

router.get(
  "/:id",
  authMiddleware,
  requireRole("ADMIN", "SUPERVISOR", "TECHNICIAN"),
  getMaintenanceById,
);

router.patch(
  "/:id",
  authMiddleware,
  requireRole("ADMIN", "SUPERVISOR", "TECHNICIAN"),
  updateMaintenance,
);

module.exports = router;
