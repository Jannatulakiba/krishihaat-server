import mongoose from "mongoose";
let promise: Promise<typeof mongoose> | null = null;

export function connectDB() {
  promise ??= mongoose.connect(process.env.MONGODB_URI!).catch((e) => { promise = null; throw e; });
  return promise;
}