const express = require("express");
const app = express();
const port = process.env.PORT || 4000;
const cors = require("cors");
const helmet = require("helmet");
const loginRoute = require("./routes/auth/loginRoute");
const cinemaRoute = require("./routes/cinemaRoute");
const youtubeRoute = require("./routes/youtubeRoute");
const movieRoute = require("./routes/movieRoute");
const showtimeRoute = require("./routes/showtimeRoute");
const cinemaLocationsRoute = require("./routes/cinemaLocationsRoute");
const blogRoute = require("./routes/blogRoute");
const commentRoute = require("./routes/commentRoute");
const streamingRoute = require("./routes/streamingRoute");
const advertRoute = require("./routes/advertRoute");
const adminLoginRoute = require("./routes/admin/adminLoginRoute");
const cookieParser = require("cookie-parser");
// Admin self-registration is disabled — anyone could otherwise mint their own
// admin account with no auth at all. New admins are created directly in the
// database. See routes/admin/adminRegisterRoute.js.
// const adminRegisterRoute = require("./routes/admin/adminRegisterRoute");
const connectDB = require("./config/dbConnection");
require("dotenv").config();

// database connection
connectDB();

// middelware
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  express.json({
    // Keep the raw bytes around for the Paystack webhook, which must verify
    // its signature against exactly what was sent, not a re-serialized copy.
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  }),
);
app.use(cookieParser());
// cors middleware
app.use(
  cors({
    origin: [
      "https://nowshowing.ng",
      "https://nowshowing.onrender.com",
      "http://localhost:5173",
      "http://localhost:5174",
    ],
    credentials: true,
  }),
);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "NowShowing API is running",
  });
});

// admin routes
app.use("/adminlogin", adminLoginRoute);
// Disabled — see the comment near the top of this file.
// app.use("/adminregister", adminRegisterRoute);
app.use("/admin", require("./routes/admin/dashboardRoute"));
app.use("/admin", require("./routes/admin/userRoute"));
app.use("/admin", require("./routes/admin/notificationRoute"));
app.use("/admin", require("./routes/admin/smmRoute"));
app.use("/admin", require("./routes/admin/virtualAccountRoute"));
app.use("/admin", require("./routes/admin/vtuRoute"));
app.use("/admin", require("./routes/admin/auditRoute"));
app.use("/admin", require("./routes/admin/reportsRoute"));
app.use("/expo-token", require("./routes/expoTokenRoute"));
app.use("/notifications", require("./routes/notificationRoute"));


// auth routes
app.use("/auth", loginRoute);
app.use("/auth", require("./routes/auth/registerRoute"));
app.use("/auth", require("./routes/auth/resetPasswordRoute"));

// Movie API routes
app.use("/cinema", cinemaRoute);
app.use("/youtube", youtubeRoute);
app.use("/cinemalocations", cinemaLocationsRoute);
app.use("/blog", blogRoute);
app.use("/streaming", streamingRoute);
app.use("/movies", movieRoute);
app.use("/showtimes", showtimeRoute);
app.use("/advert", advertRoute);
app.use("/comments", commentRoute);

// VTU api routes
app.use("/vtu", require("./routes/VTU/Airtime/airtimeRoutes"));
app.use("/vtu", require("./routes/VTU/Data/dataRoutes"));
app.use("/vtu", require("./routes/VTU/Cable/cableRoutes"));
app.use("/vtu", require("./routes/VTU/Electricity/electricityRoutes"));

// SMM api routes
app.use("/smm", require("./routes/SMM/smmRoute"));

// wallet routes
app.use("/wallet", require("./routes/wallet/virtualAccountRoute"));
app.use("/wallet", require("./routes/wallet/webhookRoute"));
app.use("/wallet", require("./routes/wallet/walletRoute"));
app.use("/wallet", require("./routes/wallet/transactionsRoute"));

// user routes
app.use("/user", require("./routes/user/passcodeRoute"));
app.use("/user", require("./routes/user/profile/profileRoute"));
app.use("/user", require("./routes/user/profile/deleteUserRoute"));

// run server
app.listen(port, () => {
  console.log(`Server running on port ${port}`);

  // Start push receipt checker (every 30 minutes)
  const { checkReceipts } = require("./services/notificationService");
  setInterval(() => {
    checkReceipts().catch((err) =>
      console.error("Receipt check error:", err)
    );
  }, 30 * 60 * 1000);
});
