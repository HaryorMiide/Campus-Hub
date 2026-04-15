const express = require("express");
const router = express.Router();

const {
  getSupervisorBuildings,
  getSupervisorHotspots,
  getSupervisorHotspotByBuildingId,
} = require("../controllers/supervisor.controller");

const {
  authMiddleware,
  requireRole,
} = require("../middleware/auth.middleware");

router.get(
  "/buildings",
  authMiddleware,
  requireRole("SUPERVISOR"),
  getSupervisorBuildings,
);

router.get(
  "/hotspots",
  authMiddleware,
  requireRole("SUPERVISOR"),
  getSupervisorHotspots,
);

router.get(
  "/hotspots/:buildingId",
  authMiddleware,
  requireRole("SUPERVISOR"),
  getSupervisorHotspotByBuildingId,
);

module.exports = router;
