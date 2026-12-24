import mongoose from "mongoose";
import { Payment } from "./payment.model.js";
import { gateway } from "./gateway.js";
import { Order } from "../order/order.model.js";
import { Batch } from "../batch/batch.model.js";
import { pageParams, paginate } from "../../utils/paginate.js";

const record = (order: any) => ({
  orderId: order._id, batchId: order.batchId, tranId: order.tranId, amount: order.totalAmount,
  buyerEmail: order.buyerEmail, operatorEmail: order.operatorEmail, cropName: order.cropName,
});
const failPage = (page: "fail" | "cancel", batchId?: unknown) =>
  `/payment/${page}${batchId ? `?batch=${batchId}` : ""}`;

export async function success(body: any) {
  const order = await Order.findOne({ tranId: String(body.tran_id) });
  if (!order) return failPage("fail");

  const result = await gateway().validate({ val_id: String(body.val_id) });
  const valid = ["VALID", "VALIDATED"].includes(result?.status)
    && result.tran_id === order.tranId
    && Number(result.amount) === order.totalAmount;
  if (!valid) return failPage("fail", order.batchId);

  let soldOut = false;
  await mongoose.connection.transaction(async (session) => {
    // claim the order first, so a repeated callback changes nothing
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: "unpaid" }, { paymentStatus: "paid" }, { session });
    if (!claimed) {
      soldOut = (await Order.findById(order._id).session(session))?.paymentStatus === "refund_pending";
      return;
    }
    const batch = await Batch.findOneAndUpdate(
      { _id: order.batchId, status: "open", availableKg: { $gte: order.quantityKg! } },
      { $inc: { availableKg: -order.quantityKg! } },
      { session, returnDocument: "after" });
    soldOut = !batch;

    await Order.updateOne({ _id: order._id },
      batch ? { status: "confirmed" } : { status: "cancelled", paymentStatus: "refund_pending" },
      { session });
    await Payment.create(
      [{ ...record(order), valId: result.val_id, cardType: result.card_type, status: "VALID" }],
      { session });
  });

  return `/payment/success?tran=${order.tranId}${soldOut ? "&soldout=1" : ""}`;
}

export async function unsuccessful(body: any, status: "FAILED" | "CANCELLED") {
  const page = status === "FAILED" ? "fail" : "cancel";
  const order = await Order.findOne({ tranId: String(body.tran_id) });
  if (!order) return failPage(page);
  if (order.status !== "pending" || order.paymentStatus !== "unpaid")
    return failPage(page, order.batchId);
  if (body.amount !== undefined && Number(body.amount) !== order.totalAmount)
    return failPage(page, order.batchId);

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: "pending", paymentStatus: "unpaid" },
    { status: "failed" }, { returnDocument: "after" });
  if (updated) await Payment.create({ ...record(updated), status });
  return failPage(page, updated?.batchId ?? order.batchId);
}

export function mine(email: string, q: any) {
  return paginate(Payment.find({ buyerEmail: email }), pageParams(q));
}