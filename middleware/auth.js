const jwt = require("jsonwebtoken");
const AdminModel = require("../models/admin");
const userModel = require("../models/user");
const { USER_JWT_SECRET, ADMIN_JWT_SECRET } = require("../config/jwtConfig");
require('dotenv').config();

// Admin auth relies on a cookie, which browsers attach automatically to any
// request to this origin — including ones triggered by a malicious page.
// Requiring the request to actually originate from a known frontend origin
// closes that gap without asking the admin frontend to send anything new.
const ALLOWED_ADMIN_ORIGINS = [
  "https://nowshowing.ng",
  "https://nowshowing.onrender.com",
  "http://localhost:5173",
  "http://localhost:5174",
];

const isTrustedAdminOrigin = (req) => {
  const origin = req.headers.origin || req.headers.referer;
  if (!origin) return true; // non-browser clients (curl/Postman) send neither
  return ALLOWED_ADMIN_ORIGINS.some((allowed) => origin.startsWith(allowed));
};

const verifyAdmin = async (req, res, next) => {
  if (!isTrustedAdminOrigin(req)) {
    return res.status(403).json({ message: "Request origin not allowed" });
  }

  const token = req.cookies.adminToken; // read from cookie

  if (!token) return res.status(401).json({ message: "No token provided" });

  try {
    const decoded = jwt.verify(token, ADMIN_JWT_SECRET);

    const admin = await AdminModel.findById(decoded.id);
    if (!admin) return res.status(401).json({ message: "Admin not found" });

    req.admin = admin;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

// for mobile
const authToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, USER_JWT_SECRET);

    const user = await userModel.findById(decoded.id);
    if (!user) return res.status(401).json({ message: "User not found" });
    if (user.isDeleted) {
      return res.status(403).json({ message: "Account has been deleted" });
    }
    if (user.status === "suspended") {
      return res.status(403).json({ message: "Account has been suspended" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

// const authToken = async (req, res, next) => {
//   const token = req.cookies.token;  

//   if (!token) return res.status(401).json({ message: "No token provided" });


//     try {
//     const decoded = jwt.verify(token, process.env.JWT_SECRET);

//     const user = await userModel.findById(decoded.id);
//     if (!user) return res.status(401).json({ message: "User not found" });

//     req.user = user;
//     next();
//   } catch (err) {
//     return res.status(401).json({ message: "Invalid or expired token" });
//   }
// }

module.exports = {verifyAdmin, authToken};
