import { User } from "../user/user.model.js";
import { Batch } from "../batch/batch.model.js";
import { Payment } from "../payment/payment.model.js";
import { AppError } from "../../utils/AppError.js";

export async function stats() {
  const [users, batches, revenue, chart] = await Promise.all([
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 },
      waiting: { $sum: { $cond: [{ $eq: ["$isVerified", true] }, 0, 1] } } } }]),
    Batch.countDocuments(),
    Payment.aggregate([{ $match: { status: "VALID" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
    Payment.aggregate([
      { $match: { status: "VALID" } },
      { $lookup: { from: Batch.collection.name, localField: "batchId", foreignField: "_id", as: "batch" } },
      { $unwind: "$batch" },
      { $group: { _id: "$batch.category", revenue: { $sum: "$amount" } } },
      { $project: { _id: 0, category: "$_id", revenue: 1 } },
      { $sort: { revenue: -1 } },
    ]),
  ]);
  const operators = users.find((u) => u._id === "operator");
  return {
    totalUsers: users.reduce((sum, u) => sum + u.count, 0),
    totalOperators: operators?.count ?? 0,
    waitingOperators: operators?.waiting ?? 0,
    totalBatches: batches,
    totalRevenue: revenue[0]?.total ?? 0,
    revenueByCategory: chart,
  };
}

export const users = (role?: string) =>
  User.find(role ? { role: String(role) } : {}).sort({ createdAt: -1 });

export async function verify(id: string, isVerified: boolean) {
  const user = await User.findOneAndUpdate(
    { _id: id, role: "operator" }, { isVerified }, { returnDocument: "after" });
  if (!user) throw new AppError(404, "Operator not found");
  return user;
}

export const batches = (status?: string) =>
  Batch.find(status ? { status: String(status) as any } : {}).sort({ createdAt: -1 });

export async function payments(status?: string) {
  const [list, revenue] = await Promise.all([
    Payment.find(status ? { status: String(status) as any } : {}).sort({ createdAt: -1 }),
    Payment.aggregate([{ $match: { status: "VALID" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
  ]);
  return { payments: list, totalRevenue: revenue[0]?.total ?? 0 };
}