const express = require("express");
const router = express.Router();

const {
  createStaff,
  getStaff,
  updateStaff,
  toggleStaffActive,
  resendOnboarding,
  getTechnicians,
  getAdminDashboard,
} = require("../controllers/admin.controller");
const { getAdminAnalytics } = require("../controllers/analytics.controller");

const {
  authMiddleware,
  requireRole,
} = require("../middleware/auth.middleware");

router.get(
  "/dashboard",
  authMiddleware,
  requireRole("ADMIN"),
  getAdminDashboard,
);

router.get(
  "/analytics",
  authMiddleware,
  requireRole("ADMIN"),
  getAdminAnalytics,
);

router.get("/staff", authMiddleware, requireRole("ADMIN"), getStaff);
router.post("/staff", authMiddleware, requireRole("ADMIN"), createStaff);
router.patch("/staff/:id", authMiddleware, requireRole("ADMIN"), updateStaff);
router.patch(
  "/staff/:id/toggle-active",
  authMiddleware,
  requireRole("ADMIN"),
  toggleStaffActive,
);
router.post(
  "/staff/:id/resend-onboarding",
  authMiddleware,
  requireRole("ADMIN"),
  resendOnboarding,
);

router.get(
  "/staff/technicians",
  authMiddleware,
  requireRole("ADMIN"),
  getTechnicians,
);

module.exports = router;
