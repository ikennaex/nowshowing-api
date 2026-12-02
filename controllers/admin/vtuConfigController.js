const vtuConfigService = require("../../services/admin/vtu/vtuConfigService");

const getVtuConfigs = async (req, res) => {
  try {
    const configs = await vtuConfigService.listConfigs();

    return res.status(200).json({
      success: true,
      data: configs,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const upsertVtuConfig = async (req, res) => {
  try {
    const { service, network, planCode, enabled, markupType, markupValue } = req.body;

    if (!service || !network) {
      return res.status(400).json({
        success: false,
        message: "service and network are required",
      });
    }

    const config = await vtuConfigService.upsertConfig({
      service,
      network,
      planCode,
      enabled,
      markupType,
      markupValue,
    });

    return res.status(200).json({
      success: true,
      data: config,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const deleteVtuConfig = async (req, res) => {
  try {
    const config = await vtuConfigService.deleteConfig(req.params.id);

    if (!config) {
      return res.status(404).json({
        success: false,
        message: "Config not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Config deleted — reverted to default (enabled, no markup)",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getVtuConfigs,
  upsertVtuConfig,
  deleteVtuConfig,
};
