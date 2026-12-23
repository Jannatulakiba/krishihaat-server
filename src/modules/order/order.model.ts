import { Schema, model } from "mongoose";

export const Order = model("Order", new Schema({
  batchId: { type: Schema.Types.ObjectId, ref: "Batch", required: true },
  batchTitle: String, cropName: String, image: String, harvestDate: Date,
  operatorEmail: String, farmName: String, buyerName: String, buyerEmail: String,
  buyerPhone: String, deliveryAddress: String, deliveryDistrict: String,
  quantityKg: Number, pricePerKg: Number, deliveryCharge: Number, totalAmount: Number,
  status: { type: String, default: "pending",
    enum: ["pending", "confirmed", "dispatched", "delivered", "failed", "cancelled"] },
  paymentStatus: { type: String, default: "unpaid", enum: ["unpaid", "paid", "refund_pending"] },
  tranId: { type: String, unique: true },
}, { timestamps: true }));