const vtuTransactionService = require("../../services/admin/vtu/vtuTransactionService");

const getVtuTransactions = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const transactions = await vtuTransactionService.listVtuTransactions({
      service: req.query.service,
      status: req.query.status,
      from: req.query.from,
      to: req.query.to,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: transactions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getVtuTransactions,
};
