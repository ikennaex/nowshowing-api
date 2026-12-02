const debitWallet = require("../../../services/wallet/debitWallet");
const creditWallet = require("../../../services/wallet/creditWallet");
const peyflexClient = require("../Services/peyFlexClient");
const {
  getConfig,
  getConfigsForService,
  applyMarkup,
} = require("../../../utils/vtu/vtuServiceConfig");

const getCableProviders = async (req, res) => {
  try {
    const response = await peyflexClient.get("/api/cable/providers/");
    const configs = await getConfigsForService("cable");

    const disabledIdentifiers = new Set(
      configs.filter((c) => !c.planCode && c.enabled === false).map((c) => c.network),
    );

    const providers = (response.data.providers || []).filter(
      (p) => !disabledIdentifiers.has(p.identifier),
    );

    res.status(200).json({ ...response.data, providers });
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
    const configs = await getConfigsForService("cable");

    const networkConfig = configs.find((c) => c.network === identifier && !c.planCode);
    if (networkConfig?.enabled === false) {
      return res.status(200).json({ ...response.data, plans: [] });
    }

    const plans = (response.data.plans || [])
      .filter((plan) => {
        const planConfig = configs.find(
          (c) => c.network === identifier && c.planCode === plan.plan_code,
        );
        return planConfig?.enabled !== false;
      })
      .map((plan) => {
        const planConfig = configs.find(
          (c) => c.network === identifier && c.planCode === plan.plan_code,
        );
        const effectiveConfig = planConfig || networkConfig || {};
        return {
          ...plan,
          amount: String(Math.round(applyMarkup(plan.amount, effectiveConfig))),
        };
      });

    res.status(200).json({ ...response.data, plans });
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

    const config = await getConfig("cable", identifier, plan);
    if (config.enabled === false) {
      return res.status(400).json({ message: "This service is temporarily unavailable" });
    }

    // Matches whatever getCablePlans displayed for this plan, so the amount
    // debited lines up with the marked-up price the user saw.
    const markedUpAmount = applyMarkup(amount, config);

    // Reserve funds before calling the provider — see airtimeController for
    // why (debiting only after a successful purchase let concurrent requests
    // all pass a balance check and all buy a real subscription before any
    // debit landed).
    const reference = "cable_" + Date.now() + "_" + userId;
    try {
      await debitWallet(userId, markedUpAmount, reference, { service: "cable", iuc, identifier, plan });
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
        amount: markedUpAmount,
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
        amount: markedUpAmount,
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
