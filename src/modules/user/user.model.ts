import { Schema, model } from "mongoose";

export const User = model("User", new Schema({
  name: String, email: String, image: String, role: String, phone: String,
  district: String, address: String, farmName: String, isVerified: Boolean, createdAt: Date,
}), "user"); // BetterAuth er collection