const express = require("express");
const router = express.Router();

const {
  getHotspots,
  getHotspotByBuildingId,
} = require("../controllers/hotspot.controller");
const {
  authMiddleware,
  requireRole,
} = require("../middleware/auth.middleware");

router.get("/", authMiddleware, requireRole("ADMIN"), getHotspots);

router.get(
  "/:buildingId",
  authMiddleware,
  requireRole("ADMIN"),
  getHotspotByBuildingId,
);

module.exports = router;
