const express = require("express");
const {
  createBuilding,
  getBuildings,
  getBuildingById,
  updateBuilding,
  toggleBuildingActive,
} = require("../controllers/building.controller");
const {
  authMiddleware,
  requireRole,
} = require("../middleware/auth.middleware");

const router = express.Router();

// Admin page can fetch all, including inactive
router.get("/", authMiddleware, getBuildings);

// Get one building
router.get("/:id", authMiddleware, getBuildingById);

// Create building
router.post("/", authMiddleware, requireRole("ADMIN"), createBuilding);

// Update building
router.patch("/:id", authMiddleware, requireRole("ADMIN"), updateBuilding);

// Activate / deactivate building
router.patch(
  "/:id/toggle-active",
  authMiddleware,
  requireRole("ADMIN"),
  toggleBuildingActive,
);

module.exports = router;
