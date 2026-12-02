const vtuServiceConfigModel = require("../../../models/vtuServiceConfig");

const listConfigs = async () => {
  return await vtuServiceConfigModel.find({}).sort({ service: 1, network: 1 });
};

const upsertConfig = async ({ service, network, planCode, enabled, markupType, markupValue }) => {
  const filter = { service, network, planCode: planCode || { $exists: false } };

  const set = { service, network };
  if (planCode) set.planCode = planCode;
  if (enabled !== undefined) set.enabled = enabled;
  if (markupType !== undefined) set.markupType = markupType;
  if (markupValue !== undefined) set.markupValue = markupValue;

  return await vtuServiceConfigModel.findOneAndUpdate(
    filter,
    { $set: set },
    { upsert: true, new: true },
  );
};

const deleteConfig = async (id) => {
  return await vtuServiceConfigModel.findByIdAndDelete(id);
};

module.exports = {
  listConfigs,
  upsertConfig,
  deleteConfig,
};
