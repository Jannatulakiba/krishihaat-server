import { User } from "../user/user.model.js";
import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { AppError } from "../../utils/AppError.js";
import { pageParams, paginate } from "../../utils/paginate.js";
import { searchRegex } from "../../utils/search.js";
import { parseDateRange } from "../../utils/dateRange.js";

const ROLES = ["user", "operator", "admin"];
const UPDATE_STATUSES = ["confirmed", "dispatched", "delivered", "cancelled"] as const;
type UpdateStatus = (typeof UPDATE_STATUSES)[number];

export async function stats(rangeParam?: unknown) {
  const { range, createdAtMatch } = parseDateRange(rangeParam);
  const paymentMatch = { status: "VALID", ...createdAtMatch };

  const [users, batches, revenue, chart, orders] = await Promise.all([
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 },
      waiting: { $sum: { $cond: [{ $eq: ["$isVerified", true] }, 0, 1] } } } }]),
    Batch.countDocuments(createdAtMatch),
    Payment.aggregate([{ $match: paymentMatch }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
    Payment.aggregate([
      { $match: paymentMatch },
      { $lookup: { from: Batch.collection.name, localField: "batchId", foreignField: "_id", as: "batch" } },
      { $unwind: "$batch" },
      { $group: { _id: "$batch.category", revenue: { $sum: "$amount" } } },
      { $project: { _id: 0, category: "$_id", revenue: 1 } },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: createdAtMatch },
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ]),
  ]);
  const operators = users.find((u) => u._id === "operator");
  return {
    range,
    totalUsers: users.reduce((sum, u) => sum + u.count, 0),
    totalOperators: operators?.count ?? 0,
    waitingOperators: operators?.waiting ?? 0,
    totalBatches: batches,
    totalRevenue: revenue[0]?.total ?? 0,
    revenueByCategory: chart,
    ordersByStatus: orders,
  };
}

export function users(q: any) {
  const filter: any = {};
  if (q.role) filter.role = String(q.role);
  if (q.search) {
    const re = searchRegex(q.search);
    filter.$or = [{ name: re }, { email: re }];
  }
  return paginate(User.find(filter), pageParams(q));
}

export async function changeRole(id: string, role: string, requesterEmail: string) {
  if (!ROLES.includes(role)) throw new AppError(400, "Invalid role");
  const user = await User.findById(id);
  if (!user) throw new AppError(404, "User not found");
  if (user.email === requesterEmail)
    throw new AppError(400, "You cannot change your own role");
  user.role = role;
  await user.save();
  return user;
}

export async function verify(id: string, isVerified: boolean) {
  const user = await User.findOneAndUpdate(
    { _id: id, role: "operator" }, { isVerified }, { returnDocument: "after" });
  if (!user) throw new AppError(404, "Operator not found");
  return user;
}

export function batches(q: any) {
  const filter: any = {};
  if (q.status) filter.status = String(q.status);
  if (q.search) {
    const re = searchRegex(q.search);
    filter.$or = [{ title: re }, { cropName: re }, { district: re }];
  }
  return paginate(Batch.find(filter), pageParams(q));
}

export async function payments(q: any) {
  const filter: any = {};
  if (q.status) filter.status = String(q.status);
  const [list, revenue] = await Promise.all([
    paginate(Payment.find(filter), pageParams(q)),
    Payment.aggregate([{ $match: { status: "VALID" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
  ]);
  return { ...list, totalRevenue: revenue[0]?.total ?? 0 };
}

export function orders(q: any) {
  const filter: any = {};
  if (q.status) filter.status = String(q.status);
  if (q.search) {
    const re = searchRegex(q.search);
    filter.$or = [{ buyerName: re }, { batchTitle: re }, { cropName: re }, { tranId: re }];
  }
  return paginate(Order.find(filter), pageParams(q));
}

export async function changeOrderStatus(id: string, status: string) {
  if (!(UPDATE_STATUSES as readonly string[]).includes(status)) throw new AppError(400, "Invalid status");
  const order = await Order.findByIdAndUpdate(
    id, { status: status as UpdateStatus }, { returnDocument: "after" });
  if (!order) throw new AppError(404, "Order not found");
  return order;
}