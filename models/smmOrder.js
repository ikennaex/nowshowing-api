const mongoose = require("mongoose");
const { Schema } = mongoose;

const smmOrderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["likes", "followers", "comments"], required: true },
    service: { type: String, required: true },
    quantity: { type: Number, required: true },
    amount: { type: Number, required: true },
    link: { type: String, required: true },
    reference: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ["pending", "fulfilled", "failed"],
      default: "pending",
    },
  },
  { timestamps: true },
);

const smmOrderModel = mongoose.model("SmmOrder", smmOrderSchema);
module.exports = smmOrderModel;
