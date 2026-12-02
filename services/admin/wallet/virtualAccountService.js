const virtualAccountModel = require("../../../models/virtualAccounts");

const withStatus = (account) => ({
  ...account.toObject(),
  status: account.dedicatedAccount ? "active" : "pending",
});

const listVirtualAccounts = async (status, page, limit) => {
  const accounts = await virtualAccountModel
    .find({})
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  const withComputedStatus = accounts.map(withStatus);

  if (!status) return withComputedStatus;

  return withComputedStatus.filter((account) => account.status === status);
};

module.exports = {
  listVirtualAccounts,
};
