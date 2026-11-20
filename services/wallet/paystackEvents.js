const crypto = require("crypto");
const virtualAccountModel = require("../../models/virtualAccounts");
const transactionModel = require("../../models/transactions");
const walletModel = require("../../models/wallet");
const creditWallet = require("./creditWallet");

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;

const isValidSignature = (req) => {
  const hash = req.headers["x-paystack-signature"];
  if (!hash || !req.rawBody) return false;

  // Sign the exact bytes Paystack sent — re-serializing the parsed body
  // (JSON.stringify(req.body)) can produce different bytes than the
  // original payload (key order, number formatting, escaping), which was
  // silently rejecting some genuine webhooks.
  const computedHash = crypto
    .createHmac("sha512", PAYSTACK_SECRET)
    .update(req.rawBody)
    .digest("hex");

  const received = Buffer.from(hash, "utf8");
  const computed = Buffer.from(computedHash, "utf8");

  if (received.length !== computed.length) return false;
  return crypto.timingSafeEqual(received, computed);
};

const processPaystackEvent = async (req, res) => {
  if (!isValidSignature(req)) {
    console.warn("Paystack webhook: invalid signature");
    return res.status(400).send("Invalid signature");
  }

  const event = req.body;

  // Handle dedicated account creation success
  if (event.event === "dedicatedaccount.assign.success") {
    const data = event.data;
    try {
      await virtualAccountModel.create({
        user: event.data.customer.metadata.userId,
        customer: data.customer,
        dedicatedAccount: data.dedicated_account,
      });
      console.log("DVA stored in DB successfully");
    } catch (err) {
      console.error("Error storing DVA in DB:", err);
      // Not the customer's money at stake here — acknowledge so Paystack
      // doesn't retry a create that may have partially succeeded.
      return res.sendStatus(200);
    }
  }

  // handle wallet funding
  else if (event.event === "charge.success") {
    const data = event.data;

    try {
      const accountNumber = data.authorization.receiver_bank_account_number;

      // get the user with the acct
      const virtualAccount = await virtualAccountModel.findOne({
        "dedicatedAccount.account_number": accountNumber,
      });

      if (!virtualAccount) {
        console.log("Virtual account not found for incoming payment");
        return res.sendStatus(200);
      }

      // to prevent duplicate transactions
      const existingTx = await transactionModel.findOne({
        reference: data.reference,
      });

      if (existingTx) {
        console.log("Duplicate transaction, already processed");
        return res.sendStatus(200);
      }

      // credit wallet
      await creditWallet({
        userId: virtualAccount.user,
        amount: data.amount / 100,
        reference: data.reference,
        source: "PAYSTACK",
        meta: data,
      });

      console.log("Wallet credited successfully:", data.reference);
    } catch (err) {
      console.error("Funding error, wallet was NOT credited:", err);
      // Return a non-2xx so Paystack retries delivery instead of treating a
      // failed credit as handled — previously this always answered 200 even
      // when creditWallet threw, silently losing the deposit.
      return res.status(500).send("Error processing payment");
    }
  }

  // Handle dedicated account creation failure
  else if (event.event === "dedicatedaccount.assign.failed") {
    console.log("DVA creation failed:", event.data?.customer?.metadata?.userId);
  }

  // Handle other/unexpected events
  else {
    console.log("Unhandled event:", event.event);
  }

  res.sendStatus(200);
};

module.exports = { processPaystackEvent };
