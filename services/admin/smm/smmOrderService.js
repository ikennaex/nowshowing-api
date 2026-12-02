const smmOrderModel = require("../../../models/smmOrder");

const getOrders = async (status, page, limit) => {
  const filter = status ? { status } : {};

  return await smmOrderModel
    .find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
};

const markFulfilled = async (id) => {
  return await smmOrderModel.findByIdAndUpdate(
    id,
    { status: "fulfilled" },
    { new: true },
  );
};

module.exports = {
  getOrders,
  markFulfilled,
};
