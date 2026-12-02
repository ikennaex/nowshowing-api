const { default: axios } = require("axios");
const peyflexClient = require("../Services/peyFlexClient");
const debitWallet = require("../../../services/wallet/debitWallet");
const creditWallet = require("../../../services/wallet/creditWallet");
const {
  getConfig,
  getConfigsForService,
  applyMarkup,
} = require("../../../utils/vtu/vtuServiceConfig");

const getDataNetworks = async (req, res) => {
  try {
    const response = await peyflexClient.get("/api/data/networks/");
    res.status(200).json(response.data);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "An error occurred while fetching available data plans.",
    });
  }
};

const getDataPlans = async (req, res) => {
  try {
    const { network } = req.body;
    const response = await peyflexClient.get(
      `/api/data/plans/?network=${network}`,
    );
    const configs = await getConfigsForService("data");

    const networkConfig = configs.find((c) => c.network === network && !c.planCode);
    if (networkConfig?.enabled === false) {
      return res.status(200).json({ ...response.data, plans: [] });
    }

    const plans = (response.data.plans || [])
      .filter((plan) => {
        const planConfig = configs.find(
          (c) => c.network === network && c.planCode === plan.plan_code,
        );
        return planConfig?.enabled !== false;
      })
      .map((plan) => {
        const planConfig = configs.find(
          (c) => c.network === network && c.planCode === plan.plan_code,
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
      error: "An error occurred while fetching available data plans.",
    });
  }
};

const buyData = async (req, res) => {
  try {
    const userId = req.user._id;
    const { mobile_number, network, plan_code } = req.body;

    // Validate input
    if (!mobile_number || !network || !plan_code) {
      return res
        .status(400)
        .json({ error: "Mobile number, amount, and plan code are required." });
    }

    const config = await getConfig("data", network, plan_code);
    if (config.enabled === false) {
      return res.status(400).json({ message: "This service is temporarily unavailable" });
    }

    // to get the amount for the data
    const networkPlans = await peyflexClient.get(
      `api/data/plans/?network=${network}`,
    );
    const planObj = networkPlans.data.plans.find(
      (plan) => plan.plan_code === plan_code,
    );

    if (!planObj?.amount) {
      return res.status(400).json({ error: "Invalid plan code" });
    }

    // Recomputed server-side from the live provider price, same as
    // getDataPlans displayed — never trust a client-sent amount.
    const amount = applyMarkup(planObj.amount, config);

    // Reserve funds before calling the provider — see buyAirtime for why
    // (debiting only after a successful purchase let concurrent requests all
    // pass a balance check and all buy real data before any debit landed).
    const reference = "data_" + Date.now() + "_" + userId;
    try {
      await debitWallet(userId, amount, reference, { service: "data", network, plan_code });
    } catch (err) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    // call provider api
    let response;
    try {
      response = await peyflexClient.post("/api/data/purchase/", req.body);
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
    const providerData = response.data;

    if (providerData.status !== "SUCCESS") {
      await creditWallet({
        userId,
        amount,
        reference: reference + "_refund",
        source: "SYSTEM",
        meta: { reason: "purchase_failed", providerData, originalReference: reference },
      }).catch((refundErr) => console.error("Refund failed:", refundErr));

      return res.status(400).json({
        message: "Data purchase failed",
        provider: providerData,
      });
    }

    res.status(200).json(response.data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "An error occurred while purchasing data." });
  }
};

module.exports = { getDataNetworks, buyData, getDataPlans };
