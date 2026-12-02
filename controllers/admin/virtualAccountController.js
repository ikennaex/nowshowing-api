const virtualAccountService = require("../../services/admin/wallet/virtualAccountService");

const getVirtualAccounts = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const accounts = await virtualAccountService.listVirtualAccounts(
      req.query.status,
      page,
      limit,
    );

    return res.status(200).json({
      success: true,
      data: accounts,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getVirtualAccounts,
};
