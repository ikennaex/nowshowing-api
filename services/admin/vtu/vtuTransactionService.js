const transactionModel = require("../../../models/transactions");

const VTU_SERVICES = ["airtime", "data", "cable", "electricity"];

const listVtuTransactions = async ({ service, status, from, to, page, limit }) => {
  const filter = {
    "meta.service": service && VTU_SERVICES.includes(service) ? service : { $in: VTU_SERVICES },
  };

  if (status) filter.status = status;

  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }

  return await transactionModel
    .find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
};

module.exports = {
  listVtuTransactions,
  VTU_SERVICES,
};
