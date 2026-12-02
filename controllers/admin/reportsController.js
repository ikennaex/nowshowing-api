const reportsService = require("../../services/admin/reports/reportsService");
const toCsv = require("../../utils/csv/toCsv");

const REPORT_TYPES = ["users", "transactions", "revenue"];

const getReport = async (req, res) => {
  const { type } = req.params;
  const { from, to, format } = req.query;

  if (!REPORT_TYPES.includes(type)) {
    return res.status(400).json({
      success: false,
      message: `type must be one of: ${REPORT_TYPES.join(", ")}`,
    });
  }

  try {
    let data;
    if (type === "users") data = await reportsService.getUsersReport();
    if (type === "transactions") data = await reportsService.getTransactionsReport({ from, to });
    if (type === "revenue") data = await reportsService.getRevenueReport({ from, to });

    if (format === "csv") {
      const rows = Array.isArray(data) ? data : [data];
      const csv = toCsv(rows);

      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${type}-report.csv"`,
      );
      return res.status(200).send(csv);
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getReport,
};
