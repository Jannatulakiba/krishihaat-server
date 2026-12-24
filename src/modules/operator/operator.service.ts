import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { AppError } from "../../utils/AppError.js";

export async function stats(email: string) {
  const [batch, revenue, byStatus] = await Promise.all([
    Batch.aggregate([{ $match: { operatorEmail: email } }, { $group: {
      _id: null, total: { $sum: 1 },
      open: { $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] } },
      sold: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 0, { $subtract: ["$totalKg", "$availableKg"] }] } },
    } }]),
    Payment.aggregate([{ $match: { operatorEmail: email, status: "VALID" } },
      { $group: { _id: null, total: { $sum: "$amount" } } }]),
    Batch.aggregate([
      { $match: { operatorEmail: email } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ]),
  ]);
  return {
    totalBatches: batch[0]?.total ?? 0, openBatches: batch[0]?.open ?? 0,
    totalKgSold: batch[0]?.sold ?? 0, totalRevenue: revenue[0]?.total ?? 0,
    batchesByStatus: byStatus,
  };
}

export async function batchOrders(id: string, email: string) {
  const batch = await Batch.findOne({ _id: id, operatorEmail: email });
  if (!batch) throw new AppError(404, "Batch not found");
  const [orders, revenue] = await Promise.all([
    Order.find({ batchId: batch._id, paymentStatus: { $ne: "unpaid" } }).sort({ createdAt: -1 }),
    Payment.aggregate([{ $match: { batchId: batch._id, status: "VALID" } },
      { $group: { _id: null, total: { $sum: "$amount" } } }]),
  ]);
  return { batch, orders, summary: {
    totalOrders: orders.length, kgSold: batch.totalKg - batch.availableKg,
    kgLeft: batch.availableKg, revenue: revenue[0]?.total ?? 0,
  } };
}