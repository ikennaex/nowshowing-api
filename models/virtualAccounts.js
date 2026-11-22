const mongoose = require("mongoose");
const { Schema } = mongoose;

const virtualAccountSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  customer: { type: Object },
  dedicatedAccount: { type: Object },
}, {timestamps: true});

const virtualAccountModel = mongoose.model(
  "VirtualAccounts",
  virtualAccountSchema,
);
module.exports = virtualAccountModel;
