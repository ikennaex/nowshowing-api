const transactionModel = require("../../../models/transactions");

// The `transactions` schema has no top-level `source` field, so the `source`
// param creditWallet/debitWallet accept is silently dropped by Mongoose's
// strict mode on save — it never actually lands in the DB. The only thing
// that reliably persists (since `meta` is a schema-less Object field) is
// `meta.adminId` (set by creditUserWallet) or `meta.admin` (set by
// debitUserWallet) — see controllers/admin/userController.js. Matching on
// either of those is what actually distinguishes an admin-initiated
// transaction from a user-initiated one.
const listAdminActions = async ({ adminId, from, to, page, limit }) => {
  const filter = adminId
    ? { $or: [{ "meta.adminId": adminId }, { "meta.admin": adminId }] }
    : {
        $or: [
          { "meta.adminId": { $exists: true } },
          { "meta.admin": { $exists: true } },
        ],
      };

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
  listAdminActions,
};
