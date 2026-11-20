const express = require("express");
const { authToken } = require("../../middleware/auth");
const { otpLimiter } = require("../../middleware/rateLimiters");
const {
  forgotPassword,
  verifyOtp,
  resetPassword,
} = require("../../controllers/auth/resetPasswordController");
const router = express.Router();

router.post("/forgot-password", otpLimiter, forgotPassword);
router.post("/verify-otp", otpLimiter, verifyOtp);
router.post("/reset-password", otpLimiter, resetPassword);

module.exports = router;
