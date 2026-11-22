const virtualAccountModel = require("../../models/virtualAccounts");
const genVirtualAccount = require("../../services/wallet/genVirtualAccount");

const createVirtualAccount = async (req, res) => {
  const user  = req.user;
  console.log(user)

  if (!user.phoneNumber) {
    return res.status(400).json({
      message: "Add a phone number to your profile before creating a virtual account",
    });
  }

  try {
    // Paystack's assign is async (webhook confirms it later), so if a
    // request is already in flight (or done), don't fire another one at
    // Paystack — just hand back what we have.
    const existing = await virtualAccountModel.findOne({ user: user._id });
    if (existing) {
      return res.status(200).json({ account: withStatus(existing) });
    }

    const result = await genVirtualAccount(user);

    const record = await virtualAccountModel.findOneAndUpdate(
      { user: user._id },
      { user: user._id, customer: result?.data?.customer },
      { upsert: true, new: true },
    );

    res.status(200).json({ account: withStatus(record) });
  } catch (err) {
    res.status(500).json({
      message: "Account creation failed",
    });
  }
};

const withStatus = (account) => ({
  ...account.toObject(),
  status: account.dedicatedAccount ? "active" : "pending",
});

const getVirtualAccount = async (req, res) => {
  const user = req.user._id

  // console.log(user)

  try {
    const account = await virtualAccountModel.findOne({user})
    if (!account) {
      return res.status(404).json({message: "No assigned VDA"})
    }
    res.status(200).json(withStatus(account))

  } catch (err) {
    console.error(err)
    res.status(500).json({message:"Error getting account details"})
  }
}

module.exports = {createVirtualAccount, getVirtualAccount}