const vtuServiceConfigModel = require("../../models/vtuServiceConfig");

const DEFAULT_CONFIG = { enabled: true, markupType: null, markupValue: 0 };

// Most specific match wins: a plan-level doc (planCode set) overrides a
// network-level doc (no planCode) for the same service+network. No matching
// doc at all means "behave exactly as before this feature existed" — enabled,
// no markup — so an unconfigured service/network/plan is a no-op.
const getConfig = async (service, network, planCode) => {
  if (planCode) {
    const planLevel = await vtuServiceConfigModel.findOne({
      service,
      network,
      planCode,
    });
    if (planLevel) return planLevel;
  }

  const networkLevel = await vtuServiceConfigModel.findOne({
    service,
    network,
    planCode: { $exists: false },
  });

  return networkLevel || DEFAULT_CONFIG;
};

// PeyFlex returns plan amounts as strings (e.g. "2100") — coerce before doing
// math, since `"2100" + markupValue` would otherwise concatenate instead of add.
const applyMarkup = (amount, config) => {
  const numericAmount = Number(amount);

  if (!config.markupType || !config.markupValue) return numericAmount;

  if (config.markupType === "percent") {
    return numericAmount * (1 + config.markupValue / 100);
  }

  return numericAmount + config.markupValue;
};

// For filtering a provider's list response (networks/providers/plans) in one
// query instead of one findOne per item.
const getConfigsForService = async (service) => {
  return await vtuServiceConfigModel.find({ service });
};

module.exports = {
  getConfig,
  applyMarkup,
  getConfigsForService,
};
