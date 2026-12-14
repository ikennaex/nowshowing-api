const debitWallet = require("../../../services/wallet/debitWallet");
const creditWallet = require("../../../services/wallet/creditWallet");
const peyflexClient = require("../Services/peyFlexClient");
const { getConfig } = require("../../../utils/vtu/vtuServiceConfig");

const getDiscoProviders = async (req, res) => {
  try {
    const response = await peyflexClient.get(
      "/api/electricity/plans/?identifier=electricity",
    );
    res.status(200).json(response.data);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error:
        "An error occurred while fetching available electricity providers.",
    });
  }
};

const verifyMeterNumber = async (req, res) => {
  const { meter, plan, type } = req.body;
  try {
    const response = await peyflexClient.get( 
      `/api/electricity/verify/?identifier=electricity&meter=${meter}&plan=${plan}&type=${type}`,
      req.body,
    );

    res.status(200).json(response.data);   
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "An error occurred while verifying meter number.", 
    });
  }
};

const buyElectricity = async (req, res) => {
  const userId = req.user._id;
  const { identifier, meter, plan, type, phone, amount } = req.body;

  // Validate input
  if (!identifier || !meter || !plan || !type || !phone || !amount) {
    return res.status(400).json({
      error: "All fields are required.",
    });
  }

  try {
    // `identifier` is a fixed "electricity" category marker on every request
    // (confirmed against the live API) — `plan` is what actually identifies
    // the disco, so that's what has to key the mute lookup.
    const config = await getConfig("electricity", plan);
    if (config.enabled === false) {
      return res.status(400).json({ message: "This service is temporarily unavailable" });
    }

    // Reserve funds before calling the provider — see airtimeController for
    // why (debiting only after a successful purchase let concurrent requests
    // all pass a balance check and all buy real units before any debit
    // landed).
    const reference = "electricity_" + Date.now() + "_" + userId;
    try {
      await debitWallet(userId, amount, reference, { service: "electricity", identifier, meter, plan, type });
    } catch (err) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    // call provider api
    let response;
    try {
      response = await peyflexClient.post("/api/electricity/subscribe/", req.body);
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
        message: "Electricity purchase failed",
        provider: providerResponse,
      });
    }

    res.status(200).json(response.data);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "An error occurred while purchasing electricity.",
    });
  }
};

module.exports = { getDiscoProviders, verifyMeterNumber, buyElectricity };
