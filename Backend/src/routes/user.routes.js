const express = require("express");
const router = express.Router();

const {
  getCurrentUserProfile,
  updateCurrentUserProfile,
  changeCurrentUserPassword,
} = require("../controllers/user.controller");

const { authMiddleware } = require("../middleware/auth.middleware");

router.get("/me", authMiddleware, getCurrentUserProfile);
router.patch("/me", authMiddleware, updateCurrentUserProfile);
router.patch("/me/password", authMiddleware, changeCurrentUserPassword);

module.exports = router;
