import { Router } from "express";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { verifyToken, verifyUser } from "../../middlewares/auth.js";

const router = Router();

router.get("/stats", verifyToken, verifyUser, async (req, res) => {
  const email: string = req.user.email;
  const [orders, spent, byStatus] = await Promise.all([
    Order.aggregate([{ $match: { buyerEmail: email } }, { $group: {
      _id: null, total: { $sum: 1 },
      active: { $sum: { $cond: [{ $in: ["$status", ["confirmed", "dispatched"]] }, 1, 0] } },
      kg: { $sum: { $cond: [{ $in: ["$status", ["confirmed", "dispatched", "delivered"]] }, "$quantityKg", 0] } },
    } }]),
    Payment.aggregate([{ $match: { buyerEmail: email, status: "VALID" } },
      { $group: { _id: null, total: { $sum: "$amount" } } }]),
    Order.aggregate([
      { $match: { buyerEmail: email } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ]),
  ]);
  res.json({
    totalOrders: orders[0]?.total ?? 0, activeOrders: orders[0]?.active ?? 0,
    totalKg: orders[0]?.kg ?? 0, totalSpent: spent[0]?.total ?? 0,
    ordersByStatus: byStatus,
  });
});
export default router;