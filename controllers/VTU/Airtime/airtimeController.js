const { default: axios } = require("axios");
const { vtuBaseUrl } = require("../vtuBaseUrl");
const peyflexClient = require("../Services/peyFlexClient");
const debitWallet = require("../../../services/wallet/debitWallet");
const creditWallet = require("../../../services/wallet/creditWallet");
const { getConfig } = require("../../../utils/vtu/vtuServiceConfig");

const getAvailableNetworks = async (req, res) => {
  try {
    const response = await peyflexClient.get("/api/airtime/networks/");
    res.status(200).json(response.data);
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ error: "An error occurred while fetching available networks." });
  }
};

const buyAirtime = async (req, res) => {
  try {
    const userId = req.user._id;
    const { mobile_number, amount, network } = req.body;

    // Validate input
    if (!mobile_number || !amount || !network) {
      console.log("Some details are missing")
      return res
        .status(400)
        .json({ error: "Mobile number, amount, and network are required." });

    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    const config = await getConfig("airtime", network);
    if (config.enabled === false) {
      return res.status(400).json({ message: "This network is temporarily unavailable" });
    }

    // Reserve the funds *before* calling the provider. Previously the wallet
    // was only debited after a successful purchase, which meant several
    // concurrent requests could all pass a balance check, all buy real
    // airtime from the provider, and only one debit would actually succeed —
    // effectively free airtime via a race condition. Debiting first means
    // every purchase attempt beyond what the balance can cover is rejected
    // here, before any money is spent with the provider.
    const reference = "airtime_" + Date.now() + "_" + userId;
    try {
      await debitWallet(userId, numericAmount, reference, {
        service: "airtime",
        network,
        mobile_number,
      });
    } catch (err) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    // call peyflex api
    let response;
    try {
      response = await peyflexClient.post("/api/airtime/topup/", req.body);
    } catch (err) {
      await creditWallet({
        userId,
        amount: numericAmount,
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
        amount: numericAmount,
        reference: reference + "_refund",
        source: "SYSTEM",
        meta: { reason: "purchase_failed", providerData, originalReference: reference },
      }).catch((refundErr) => console.error("Refund failed:", refundErr));

      return res.status(400).json({
        message: "Airtime purchase failed",
        provider: providerData,
      });
    }

    res.status(200).json(response.data);
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ error: "An error occurred while processing your request." });
  }
};

module.exports = { getAvailableNetworks, buyAirtime };
