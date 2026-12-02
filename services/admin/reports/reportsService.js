const userModel = require("../../../models/user");
const transactionModel = require("../../../models/transactions");

const dateFilter = (from, to) => {
  if (!from && !to) return null;

  const filter = {};
  if (from) filter.$gte = new Date(from);
  if (to) filter.$lte = new Date(to);
  return filter;
};

const getUsersReport = async () => {
  return await userModel
    .find({})
    .select("firstName lastName email phoneNumber status createdAt")
    .sort({ createdAt: -1 })
    .lean();
};

const getTransactionsReport = async ({ from, to }) => {
  const filter = {};
  const createdAt = dateFilter(from, to);
  if (createdAt) filter.createdAt = createdAt;

  return await transactionModel
    .find(filter)
    .select("user type amount status reference description createdAt")
    .sort({ createdAt: -1 })
    .lean();
};

const getRevenueReport = async ({ from, to }) => {
  const match = { status: "success" };
  const createdAt = dateFilter(from, to);
  if (createdAt) match.createdAt = createdAt;

  const result = await transactionModel.aggregate([
    { $match: match },
    { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
  ]);

  return {
    totalRevenue: result[0]?.total || 0,
    transactionCount: result[0]?.count || 0,
    from: from || null,
    to: to || null,
  };
};

module.exports = {
  getUsersReport,
  getTransactionsReport,
  getRevenueReport,
};
