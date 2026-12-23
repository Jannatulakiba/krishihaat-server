import { Schema, model } from "mongoose";

export const Payment = model("Payment", new Schema({
  orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
  batchId: { type: Schema.Types.ObjectId, ref: "Batch", required: true },
  tranId: String, valId: String, amount: Number,
  currency: { type: String, default: "BDT" },
  status: { type: String, enum: ["VALID", "FAILED", "CANCELLED"] },
  cardType: String, buyerEmail: String, operatorEmail: String, cropName: String,
}, { timestamps: true }));