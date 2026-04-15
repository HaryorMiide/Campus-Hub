const express = require("express");
const router = express.Router();

const {
  getDepartments,
  createDepartment,
  updateDepartment,
  toggleDepartmentActive,
} = require("../controllers/department.controller");

const {
  authMiddleware,
  requireRole,
} = require("../middleware/auth.middleware");

router.get("/", authMiddleware, requireRole("ADMIN"), getDepartments);
router.post("/", authMiddleware, requireRole("ADMIN"), createDepartment);
router.patch("/:id", authMiddleware, requireRole("ADMIN"), updateDepartment);
router.patch(
  "/:id/toggle-active",
  authMiddleware,
  requireRole("ADMIN"),
  toggleDepartmentActive,
);

module.exports = router;
