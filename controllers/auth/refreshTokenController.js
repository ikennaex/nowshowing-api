const jwt = require("jsonwebtoken");
const userModel = require("../../models/user");
const { USER_JWT_SECRET, REFRESH_JWT_SECRET } = require("../../config/jwtConfig");

const refreshTokenHandler = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken)
      return res.status(401).json({ message: "No refresh token" });

    const decoded = jwt.verify(refreshToken, REFRESH_JWT_SECRET);

    const user = await userModel.findById(decoded.id).select("+refreshToken");

    if (!user || user.refreshToken !== refreshToken) {
      return res.status(403).json({ message: "Refresh token mismatch" });
    }
    if (user.isDeleted || user.status === "suspended") {
      return res.status(403).json({ message: "Account is not active" });
    }

    const newAccessToken = jwt.sign(
      { id: user._id, userType: decoded.userType },
      USER_JWT_SECRET,
      { expiresIn: "15m" },
    );

    res.json({ accessToken: newAccessToken });
  } catch (err) {
    console.error("Refresh error:", err);
    res.status(403).json({ message: "Invalid or expired refresh token" });
  }
};

module.exports = { refreshTokenHandler };
