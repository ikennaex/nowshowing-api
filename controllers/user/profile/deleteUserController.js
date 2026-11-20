const crypto = require("crypto");
const userModel = require("../../../models/user");
const confirmDeleteAccountMail = require("../../../utils/emails/confirmDeleteAccountMail");

const htmlPage = (title, message) => `
  <!doctype html>
  <html>
    <head><meta charset="utf-8" /><title>${title}</title></head>
    <body style="font-family: sans-serif; max-width: 480px; margin: 60px auto; text-align: center; color: #222;">
      <h2>${title}</h2>
      <p>${message}</p>
    </body>
  </html>
`;

const deleteAccount = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await userModel.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.isDeleted = true;
    user.deletedAt = new Date();

    await user.save();

    return res.status(200).json({
      message: "Account deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error" });
  }
};

const requestDeleteAccountWeb = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email is required",
      });
    }

    const user = await userModel.findOne({ email });

    if (!user) {
      return res.status(200).json({
        message:
          "If an account exists with this email, your deletion request has been received.",
      });
    }

    // Require the email owner to confirm via a link before anything is
    // deleted — previously this endpoint deleted the account immediately
    // from just an email address, with no proof of ownership. Response text
    // below is unchanged from before so nothing on the frontend needs to
    // handle a different message.
    const rawToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    user.deletionToken = hashedToken;
    user.deletionTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const baseUrl =
      process.env.API_BASE_URL || `${req.protocol}://${req.get("host")}`;
    const confirmUrl = `${baseUrl}/user/account/confirm-delete?token=${rawToken}&email=${encodeURIComponent(user.email)}`;

    await confirmDeleteAccountMail({ email: user.email, confirmUrl });

    return res.status(200).json({
      message:
        "Your deletion request has been received. We will process it within 30 days.",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

const confirmDeleteAccountWeb = async (req, res) => {
  try {
    const { token, email } = req.query;

    if (!token || !email) {
      return res
        .status(400)
        .send(htmlPage("Invalid link", "This deletion link is invalid."));
    }

    const hashedToken = crypto.createHash("sha256").update(String(token)).digest("hex");

    const user = await userModel
      .findOne({ email })
      .select("+deletionToken +deletionTokenExpires");

    if (
      !user ||
      !user.deletionToken ||
      user.deletionToken !== hashedToken ||
      !user.deletionTokenExpires ||
      user.deletionTokenExpires < Date.now()
    ) {
      return res
        .status(400)
        .send(
          htmlPage(
            "Link expired",
            "This deletion link is invalid or has expired. Please submit a new deletion request.",
          ),
        );
    }

    user.isDeleted = true;
    user.deletedAt = new Date();
    user.deletionToken = undefined;
    user.deletionTokenExpires = undefined;
    await user.save();

    return res
      .status(200)
      .send(
        htmlPage(
          "Account deleted",
          "Your account deletion request has been confirmed. We will process it within 30 days.",
        ),
      );
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .send(htmlPage("Something went wrong", "Please try again later."));
  }
};

module.exports = { deleteAccount, requestDeleteAccountWeb, confirmDeleteAccountWeb };