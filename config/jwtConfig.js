require("dotenv").config();

// Admin tokens fall back to JWT_SECRET if ADMIN_JWT_SECRET isn't set yet,
// so this is safe to deploy before the new env var exists. Set
// ADMIN_JWT_SECRET in production to fully separate the admin trust boundary
// from user tokens.
const USER_JWT_SECRET = process.env.JWT_SECRET;
const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET;
const REFRESH_JWT_SECRET = process.env.JWT_REFRESH_SECRET;

module.exports = { USER_JWT_SECRET, ADMIN_JWT_SECRET, REFRESH_JWT_SECRET };
