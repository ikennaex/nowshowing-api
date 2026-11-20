const express = require("express");
const {
  handleLogin,
  handleLogout,
} = require("../../controllers/auth/loginController");
const { refreshTokenHandler } = require("../../controllers/auth/refreshTokenController");
const { loginLimiter } = require("../../middleware/rateLimiters");
const router = express.Router();

router.post("/login", loginLimiter, handleLogin);
router.post("/refresh", refreshTokenHandler);
router.post("/logout", handleLogout);

module.exports = router;
