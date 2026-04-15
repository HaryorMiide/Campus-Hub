const express = require("express");
const {
  getCategories,
  getCategoryRouting,
  updateCategoryRouting,
} = require("../controllers/category.controller");
const {
  authMiddleware,
  requireRole,
} = require("../middleware/auth.middleware");

const router = express.Router();

// Public / shared route for normal category list
router.get("/", getCategories);

// Admin-only routing config routes
router.get(
  "/routing",
  authMiddleware,
  requireRole("ADMIN"),
  getCategoryRouting,
);

router.patch(
  "/routing/:categoryId",
  authMiddleware,
  requireRole("ADMIN"),
  updateCategoryRouting,
);

module.exports = router;
