const express = require("express");
const router = express.Router();

const {
  getStudents,
  getStudentById,
} = require("../controllers/student.controller");

const {
  authMiddleware,
  requireRole,
} = require("../middleware/auth.middleware");

// Only ADMIN can view students
router.get("/", authMiddleware, requireRole("ADMIN"), getStudents);

router.get("/:id", authMiddleware, requireRole("ADMIN"), getStudentById);

module.exports = router;
