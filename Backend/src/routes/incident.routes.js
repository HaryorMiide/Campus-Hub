const express = require("express");
const {
  checkDuplicateIncidents,
  createIncident,
  getMyIncidents,
  getIncidentById,
  getAdminIncidents,
  getAdminIncidentById,
  assignIncident,
  updateIncidentStatus,
  getSupervisorIncidents,
  getTechnicianIncidents,
  getStaffIncidentById,
  assignIncidentAsSupervisor,
  updateIncidentStatusAsStaff,
} = require("../controllers/incident.controller");

const {
  authMiddleware,
  requireRole,
} = require("../middleware/auth.middleware");

const { uploadIncidentMedia } = require("../middleware/upload.middleware");

const router = express.Router();

// Admin routes
router.get(
  "/admin/all",
  authMiddleware,
  requireRole("ADMIN"),
  getAdminIncidents,
);

router.get(
  "/admin/:id",
  authMiddleware,
  requireRole("ADMIN"),
  getAdminIncidentById,
);

router.patch(
  "/admin/:id/assign",
  authMiddleware,
  requireRole("ADMIN"),
  assignIncident,
);

router.patch(
  "/admin/:id/status",
  authMiddleware,
  requireRole("ADMIN"),
  updateIncidentStatus,
);

// Supervisor / Technician routes
router.get(
  "/staff/supervisor",
  authMiddleware,
  requireRole("SUPERVISOR"),
  getSupervisorIncidents,
);

router.get(
  "/staff/technician",
  authMiddleware,
  requireRole("TECHNICIAN"),
  getTechnicianIncidents,
);

router.get(
  "/staff/:id",
  authMiddleware,
  requireRole("SUPERVISOR", "TECHNICIAN"),
  getStaffIncidentById,
);

router.patch(
  "/staff/:id/assign",
  authMiddleware,
  requireRole("SUPERVISOR"),
  assignIncidentAsSupervisor,
);

router.patch(
  "/staff/:id/status",
  authMiddleware,
  requireRole("SUPERVISOR", "TECHNICIAN"),
  updateIncidentStatusAsStaff,
);

// Student/shared routes
router.post("/check-duplicates", authMiddleware, checkDuplicateIncidents);

router.post(
  "/",
  authMiddleware,
  (req, res, next) => {
    uploadIncidentMedia(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          statusCode: 400,
          message: err.message,
          data: {},
        });
      }
      next();
    });
  },
  createIncident,
);

router.get("/my", authMiddleware, getMyIncidents);
router.get("/:id", authMiddleware, getIncidentById);

module.exports = router;
