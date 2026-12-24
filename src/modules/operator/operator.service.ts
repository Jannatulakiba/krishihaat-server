import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { AppError } from "../../utils/AppError.js";
import { parseDateRange } from "../../utils/dateRange.js";

export async function stats(email: string, rangeParam?: unknown) {
  const { range, createdAtMatch } = parseDateRange(rangeParam);
  const batchMatch = { operatorEmail: email, ...createdAtMatch };
  const paymentMatch = { operatorEmail: email, status: "VALID", ...createdAtMatch };

  const [batchStats, revenue] = await Promise.all([
    Batch.aggregate([
      { $match: batchMatch },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                open: { $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] } },
                sold: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 0, { $subtract: ["$totalKg", "$availableKg"] }] } },
              },
            },
          ],
          byStatus: [
            { $group: { _id: "$status", count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
            { $project: { _id: 0, status: "$_id", count: 1 } },
          ],
        },
      },
    ]),
    Payment.aggregate([
      { $match: paymentMatch },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
  ]);

  const summary = batchStats[0]?.summary?.[0];
  const batchesByStatus: { status: string; count: number }[] = batchStats[0]?.byStatus ?? [];
  return {
    range,
    totalBatches: batchesByStatus.reduce((sum, row) => sum + row.count, 0),
    openBatches: summary?.open ?? 0,
    totalKgSold: summary?.sold ?? 0,
    totalRevenue: revenue[0]?.total ?? 0,
    batchesByStatus,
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
