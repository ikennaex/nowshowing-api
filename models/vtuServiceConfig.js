const mongoose = require("mongoose");
const { Schema } = mongoose;

const vtuServiceConfigSchema = new Schema(
  {
    service: {
      type: String,
      enum: ["airtime", "data", "cable", "electricity"],
      required: true,
    },
    network: { type: String, required: true, trim: true },
    // Plan-level override for Data/Cable. Omitted = applies to the whole
    // network/provider (every plan under it), unless a more specific
    // planCode-level doc also exists.
    planCode: { type: String, trim: true },
    enabled: { type: Boolean, default: true },
    markupType: { type: String, enum: ["fixed", "percent"] },
    markupValue: { type: Number, default: 0 },
  },
  { timestamps: true },
);

vtuServiceConfigSchema.index(
  { service: 1, network: 1, planCode: 1 },
  { unique: true },
);

const vtuServiceConfigModel = mongoose.model(
  "VtuServiceConfig",
  vtuServiceConfigSchema,
);
module.exports = vtuServiceConfigModel;
