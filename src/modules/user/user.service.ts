import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { parseDateRange } from "../../utils/dateRange.js";

export async function stats(email: string, rangeParam?: unknown) {
  const { range, createdAtMatch } = parseDateRange(rangeParam);
  const orderMatch = { buyerEmail: email, ...createdAtMatch };
  const paymentMatch = { buyerEmail: email, status: "VALID", ...createdAtMatch };

  const [orderStats, spent] = await Promise.all([
    Order.aggregate([
      { $match: orderMatch },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                active: { $sum: { $cond: [{ $in: ["$status", ["confirmed", "dispatched"]] }, 1, 0] } },
                kg: { $sum: { $cond: [{ $in: ["$status", ["confirmed", "dispatched", "delivered"]] }, "$quantityKg", 0] } },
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

  const summary = orderStats[0]?.summary?.[0];
  const ordersByStatus: { status: string; count: number }[] = orderStats[0]?.byStatus ?? [];
  const totalOrders = ordersByStatus.reduce((sum, row) => sum + row.count, 0);

  return {
    range,
    totalOrders,
    activeOrders: summary?.active ?? 0,
    totalKg: summary?.kg ?? 0,
    totalSpent: spent[0]?.total ?? 0,
    ordersByStatus,
  };
}
