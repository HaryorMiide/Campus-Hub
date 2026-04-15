const express = require("express");
const router = express.Router();

const {
  verifyAccessCode,
  setPassword,
} = require("../controllers/staffOnboarding.controller");

router.post("/verify", verifyAccessCode);
router.post("/set-password", setPassword);

module.exports = router;
