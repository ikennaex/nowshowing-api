const walletModel = require("../../models/wallet");
const smmOrderModel = require("../../models/smmOrder");
const debitWallet = require("../../services/wallet/debitWallet");
const creditWallet = require("../../services/wallet/creditWallet");
const notifyAdminSmm = require("../../utils/emails/notifyAdminSmm");
const applyMarkup = require("../../utils/smm/applyMarkup");
const getAllServices = require("../../utils/smm/getAllServices");
const groupServicesByType = require("../../utils/smm/groupServicesByType");
const markup = require("../../config/markupConfig");

const detectPlatform = (name) => {
  const lower = name.toLowerCase();
  if (lower.includes("instagram")) return "instagram";
  if (lower.includes("tiktok")) return "tiktok";
  if (lower.includes("facebook")) return "facebook";
  if (lower.includes("youtube")) return "youtube";
  if (lower.includes("twitter")) return "twitter";
  return null;
};

// The client only ever sends back a price it read from getLikesServices /
// getFollowersServices / getCommentServices, so recomputing it here from the
// same catalog + markup should match exactly for a genuine request. This
// closes the gap where a request could previously claim any `amount` it
// liked while still asking for a real quantity/service to be fulfilled.
const computeAuthoritativeAmount = async (serviceId, quantity, type) => {
  const services = await getAllServices();
  const svc = Array.isArray(services)
    ? services.find((s) => String(s.service) === String(serviceId))
    : null;

  if (!svc) return null;

  const platform = detectPlatform(svc.name || "");
  const multiplier = (platform && markup[type]?.[platform]) || 1;
  const unitRate = parseFloat(svc.rate) * multiplier;

  if (!Number.isFinite(unitRate)) return null;

  return Number(((Number(quantity) / 1000) * unitRate).toFixed(2));
};

const getLikesServices = async (req, res) => {
  try {
    const services = await getAllServices();

    const groupedLikes = groupServicesByType(services, "likes");

    groupedLikes.instagram = applyMarkup(groupedLikes.instagram, "likes");
    groupedLikes.tiktok = applyMarkup(groupedLikes.tiktok, "likes");
    groupedLikes.facebook = applyMarkup(groupedLikes.facebook, "likes");
    groupedLikes.youtube = applyMarkup(groupedLikes.youtube, "likes"); 

    res.json(groupedLikes);
  } catch (error) {
    res.status(500).json({
      error: "Failed to fetch like services", 
    });
  }
};

const buyLikes = async (req, res) => {
  const userId = req.user._id;
  const {
    service,
    name,
    quantity,
    amount,
    category,
    refill,
    average_time,
    link,
  } = req.body;
  if (
    !service ||
    !name ||
    !category ||
    refill === undefined ||
    !average_time ||
    !link ||
    quantity === undefined ||
    amount === undefined
  ) {
    return res.status(400).json({
      error:
        "service, name, quantity, amount, category, refill, average_time, link are required.",
    });
  }
  try {
    const authoritativeAmount = await computeAuthoritativeAmount(service, quantity, "likes");
    if (authoritativeAmount === null) {
      return res.status(400).json({ error: "Invalid service selected." });
    }

    // check wallet balance
    const wallet = await walletModel.findOne({ user: userId });
    if (!wallet || wallet.balance < authoritativeAmount) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    // Debit before notifying admin to fulfill — previously the notification
    // (which is what actually triggers real money being spent to fulfill the
    // order) went out regardless of whether the debit that followed it
    // actually succeeded.
    const reference = "smmlikes_" + Date.now() + "_" + userId;
    try {
      await debitWallet(userId, authoritativeAmount, reference, {
        service: "smmlikes",
        requestedService: service,
        quantity,
      });
    } catch (err) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    try {
      const emailResult = await notifyAdminSmm({
        service,
        name,
        quantity,
        amount: authoritativeAmount,
        category,
        refill,
        average_time,
        link,
        serviceName: "Likes",
      });
      if (emailResult?.error) throw new Error("Failed to notify admin");
    } catch (err) {
      await creditWallet({
        userId,
        amount: authoritativeAmount,
        reference: reference + "_refund",
        source: "SYSTEM",
        meta: { reason: "admin_notify_failed", originalReference: reference },
      }).catch((refundErr) => console.error("Refund failed:", refundErr));
      throw err;
    }

    // Order tracking so admin can see/fulfill this in the admin panel instead
    // of only via the email above — failing to record it shouldn't deny the
    // user a service they already paid for, so it's logged, not thrown.
    smmOrderModel
      .create({
        user: userId,
        type: "likes",
        service,
        quantity,
        amount: authoritativeAmount,
        link,
        reference,
      })
      .catch((err) => console.error("Failed to record SMM order:", err));

    res.status(200).json({
      message: `Request has been proceesed succussfully, should be fulfilled in ${average_time}`,
    });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ error: "An error occurred while processing your request." });
  }
};

const getFollowersServices = async (req, res) => {
  try {
    const services = await getAllServices();

    const groupedFollowers = groupServicesByType(services, ["followers", "subscribers"]);

    groupedFollowers.instagram = applyMarkup(groupedFollowers.instagram, "followers");
    groupedFollowers.tiktok = applyMarkup(groupedFollowers.tiktok, "followers");
    groupedFollowers.facebook = applyMarkup(groupedFollowers.facebook, "followers");

    res.json(groupedFollowers);
  } catch (error) {
    res.status(500).json({
      error: "Failed to fetch follower services",
    });
  }
};

const buyFollowers = async (req, res) => {
  const userId = req.user._id;
  const {
    service,
    name,
    quantity,
    amount,
    category,
    refill,
    average_time,
    link,
  } = req.body;
  if (
    !service ||
    !name ||
    !category ||
    refill === undefined ||
    !average_time ||
    !link ||
    quantity === undefined ||
    amount === undefined
  ) {
    return res.status(400).json({
      error:
        "service, name, quantity, amount, category, refill, average_time, link are required.",
    });
  }
  try {
    const authoritativeAmount = await computeAuthoritativeAmount(service, quantity, "followers");
    if (authoritativeAmount === null) {
      return res.status(400).json({ error: "Invalid service selected." });
    }

    // check wallet balance
    const wallet = await walletModel.findOne({ user: userId });
    if (!wallet || wallet.balance < authoritativeAmount) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    // Debit before notifying admin to fulfill — see buyLikes for why.
    const reference = "smmfollowers_" + Date.now() + "_" + userId;
    try {
      await debitWallet(userId, authoritativeAmount, reference, {
        service: "smmfollowers",
        requestedService: service,
        quantity,
      });
    } catch (err) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    try {
      const emailResult = await notifyAdminSmm({
        service,
        name,
        quantity,
        amount: authoritativeAmount,
        category,
        refill,
        average_time,
        link,
        serviceName: "Followers",
      });
      if (emailResult?.error) throw new Error("Failed to notify admin");
    } catch (err) {
      await creditWallet({
        userId,
        amount: authoritativeAmount,
        reference: reference + "_refund",
        source: "SYSTEM",
        meta: { reason: "admin_notify_failed", originalReference: reference },
      }).catch((refundErr) => console.error("Refund failed:", refundErr));
      throw err;
    }

    smmOrderModel
      .create({
        user: userId,
        type: "followers",
        service,
        quantity,
        amount: authoritativeAmount,
        link,
        reference,
      })
      .catch((err) => console.error("Failed to record SMM order:", err));

    res.status(200).json({
      message: `Request has been proceesed succussfully, should be fulfilled in ${average_time}`,
    });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ error: "An error occurred while processing your request." });
  }
};

const getCommentServices = async (req, res) => {
  try {
    const services = await getAllServices();

    const groupedComments = groupServicesByType(services, "comments");

    groupedComments.instagram = applyMarkup(groupedComments.instagram, "comments");
    groupedComments.tiktok = applyMarkup(groupedComments.tiktok, "comments");
    groupedComments.facebook = applyMarkup(groupedComments.facebook, "comments");
    groupedComments.youtube = applyMarkup(groupedComments.youtube, "comments");
    groupedComments.twitter = applyMarkup(groupedComments.twitter, "comments");

    res.json(groupedComments);
  } catch (error) {
    res.status(500).json({
      error: "Failed to fetch comment services",
    });
  }
}

const buyComments = async (req, res) => {
  const userId = req.user._id;
  const {
    service,
    name,
    quantity,
    amount,
    category,
    refill,
    average_time,
    link,
  } = req.body;
  if (
    !service ||
    !name ||
    !category ||
    refill === undefined ||
    !average_time ||
    !link ||
    quantity === undefined ||
    amount === undefined
  ) {
    return res.status(400).json({
      error:
        "service, name, quantity, amount, category, refill, average_time, link are required.",
    });
  }
  try {
    const authoritativeAmount = await computeAuthoritativeAmount(service, quantity, "comments");
    if (authoritativeAmount === null) {
      return res.status(400).json({ error: "Invalid service selected." });
    }

    // check wallet balance
    const wallet = await walletModel.findOne({ user: userId });
    if (!wallet || wallet.balance < authoritativeAmount) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    // Debit before notifying admin to fulfill — see buyLikes for why.
    const reference = "smmComments_" + Date.now() + "_" + userId;
    try {
      await debitWallet(userId, authoritativeAmount, reference, {
        service: "smmComments",
        requestedService: service,
        quantity,
      });
    } catch (err) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    try {
      const emailResult = await notifyAdminSmm({
        service,
        name,
        quantity,
        amount: authoritativeAmount,
        category,
        refill,
        average_time,
        link,
        serviceName: "Comments",
      });
      if (emailResult?.error) throw new Error("Failed to notify admin");
    } catch (err) {
      await creditWallet({
        userId,
        amount: authoritativeAmount,
        reference: reference + "_refund",
        source: "SYSTEM",
        meta: { reason: "admin_notify_failed", originalReference: reference },
      }).catch((refundErr) => console.error("Refund failed:", refundErr));
      throw err;
    }

    smmOrderModel
      .create({
        user: userId,
        type: "comments",
        service,
        quantity,
        amount: authoritativeAmount,
        link,
        reference,
      })
      .catch((err) => console.error("Failed to record SMM order:", err));

    res.status(200).json({
      message: `Request has been proceesed succussfully, should be fulfilled in ${average_time}`,
    });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ error: "An error occurred while processing your request." });
  }
};

module.exports = {
  getLikesServices,
  getFollowersServices,
  buyLikes,
  buyFollowers,
  getCommentServices,
  buyComments
};
