const rateLimit = require("express-rate-limit");

// Generous ceilings — these exist to stop scripted brute-force/credential
// stuffing, not to interfere with normal retries from a real user.
const jsonTooManyRequests = (message) => (req, res) => {
  res.status(429).json({ message });
};

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: jsonTooManyRequests("Too many attempts. Please try again later."),
});

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: jsonTooManyRequests("Too many attempts. Please try again later."),
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: jsonTooManyRequests("Too many attempts. Please try again later."),
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: jsonTooManyRequests("Too many attempts. Please try again later."),
});

module.exports = {
  loginLimiter,
  adminLoginLimiter,
  otpLimiter,
  registerLimiter,
};
