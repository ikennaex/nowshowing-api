const auditService = require("../../services/admin/audit/auditService");

const getAuditLog = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const actions = await auditService.listAdminActions({
      adminId: req.query.adminId,
      from: req.query.from,
      to: req.query.to,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: actions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getAuditLog,
};
