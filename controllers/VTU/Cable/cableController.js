const debitWallet = require("../../../services/wallet/debitWallet");
const creditWallet = require("../../../services/wallet/creditWallet");
const peyflexClient = require("../Services/peyFlexClient");

const getCableProviders = async (req, res) => {
  try {
    const response = await peyflexClient.get("/api/cable/providers/");
    res.status(200).json(response.data);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "An error occurred while fetching available cable providers.",
    });
  }
};

const getCablePlans = async (req, res) => {
  try {
    const { identifier } = req.body;
    const response = await peyflexClient.get(`/api/cable/plans/${identifier}/`);
    res.status(200).json(response.data);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "An error occurred while fetching available cable providers.",
    });
  }
};

const verifyIuc = async (req, res) => {
  try {
    const { iuc, identifier } = req.body;
    const response = await peyflexClient.post(`/api/cable/verify/`, {
      iuc,
      identifier,
    });
    res.status(200).json(response.data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "An error occurred while verifying IUC." });
  }
};

const buyCableSubscription = async (req, res) => {
  try {
    const userId = req.user._id;
    const { iuc, identifier, plan, phone, amount } = req.body;

    // Validate input
    if (!iuc || !identifier || !plan || !phone || !amount) {
      return res.status(400).json({
        error: "All fields are required.",
      });
    }

    // Reserve funds before calling the provider — see airtimeController for
    // why (debiting only after a successful purchase let concurrent requests
    // all pass a balance check and all buy a real subscription before any
    // debit landed).
    const reference = "cable_" + Date.now() + "_" + userId;
    try {
      await debitWallet(userId, amount, reference, { service: "cable", iuc, identifier, plan });
    } catch (err) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    // call provider api
    let response;
    try {
      response = await peyflexClient.post("/api/cable/subscribe/", req.body);
    } catch (err) {
      await creditWallet({
        userId,
        amount,
        reference: reference + "_refund",
        source: "SYSTEM",
        meta: { reason: "provider_unreachable", originalReference: reference },
      }).catch((refundErr) => console.error("Refund failed:", refundErr));
      throw err;
    }

    const providerResponse = response.data;
    if (providerResponse.status !== "SUCCESS") {
      await creditWallet({
        userId,
        amount,
        reference: reference + "_refund",
        source: "SYSTEM",
        meta: { reason: "purchase_failed", providerResponse, originalReference: reference },
      }).catch((refundErr) => console.error("Refund failed:", refundErr));

      return res.status(400).json({
        message: "Cable purchase failed",
        provider: providerResponse,
      });
    }

    res.status(200).json(response.data);
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ error: "An error occurred while subscribing to cable." });
  }
};

module.exports = {
  getCableProviders,
  getCablePlans,
  verifyIuc,
  buyCableSubscription,
};
