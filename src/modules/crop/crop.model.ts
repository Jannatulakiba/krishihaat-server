import { Schema, model } from "mongoose";

export const Crop = model("Crop", new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  category: { type: String, required: true,
    enum: ["Fruit", "Vegetable", "Rice & Grain", "Fish", "Honey & Dairy", "Spice"] },
  image: { type: String, required: true },
  season: String, description: String,
  isActive: { type: Boolean, default: true },
}, { timestamps: true }));