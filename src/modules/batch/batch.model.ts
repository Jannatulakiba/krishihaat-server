import { Schema, model } from "mongoose";

const num = (min: number) => ({ type: Number, required: true, min });
const text = { type: String, required: true };

export const Batch = model("Batch", new Schema({
  cropId: { type: Schema.Types.ObjectId, ref: "Crop", required: true },
  cropName: String, category: String,
  title: text, description: text, image: text, district: text,
  harvestDate: { type: Date, required: true },
  totalKg: num(1), availableKg: num(0), pricePerKg: num(1), minOrderKg: num(1), deliveryCharge: num(0),
  status: { type: String, default: "open", enum: ["open", "dispatched", "delivered", "cancelled"] },
  operatorName: String, operatorEmail: String, farmName: String,
}, { timestamps: true }));