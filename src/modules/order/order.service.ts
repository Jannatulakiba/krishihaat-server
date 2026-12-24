import { randomBytes } from "node:crypto";
import { Order } from "./order.model.js";
import { Batch } from "../batch/batch.model.js";
import { gateway } from "../payment/gateway.js";
import { AppError } from "../../utils/AppError.js";
import { pageParams, paginate } from "../../utils/paginate.js";

export async function create(body: any, user: any) {
  const batch = await Batch.findById(body.batchId);
  if (!batch) throw new AppError(404, "Batch not found");
  if (batch.status !== "open" || batch.harvestDate <= new Date())
    throw new AppError(400, "This batch is not taking orders");

  const qty = Number(body.quantityKg);
  if (!Number.isInteger(qty) || qty < batch.minOrderKg || qty > batch.availableKg)
    throw new AppError(400, `Order a whole number from ${batch.minOrderKg} to ${batch.availableKg} kg`);

  const phone = String(body.phone ?? "").trim();
  const address = String(body.address ?? "").trim();
  const district = String(body.district ?? "").trim();
  if (!phone || !address || !district) throw new AppError(400, "Phone, district and address are required");

  const totalAmount = qty * batch.pricePerKg + batch.deliveryCharge;
  const tranId = `KH${Date.now()}${randomBytes(4).toString("hex")}`;

  const order = await Order.create({
    batchId: batch._id, batchTitle: batch.title, cropName: batch.cropName, image: batch.image,
    harvestDate: batch.harvestDate, operatorEmail: batch.operatorEmail, farmName: batch.farmName,
    buyerName: user.name, buyerEmail: user.email, buyerPhone: phone,
    deliveryAddress: address, deliveryDistrict: district, quantityKg: qty,
    pricePerKg: batch.pricePerKg, deliveryCharge: batch.deliveryCharge, totalAmount, tranId,
  });

  const callback = `${process.env.SERVER_URL}/api/payments`;
  const response = await gateway().init({
    total_amount: totalAmount, currency: "BDT", tran_id: tranId,
    success_url: `${callback}/success`, fail_url: `${callback}/fail`, cancel_url: `${callback}/cancel`,
    shipping_method: "Courier", product_name: batch.title, product_category: batch.category,
    product_profile: "general",
    cus_name: user.name, cus_email: user.email, cus_phone: phone, cus_add1: address,
    cus_city: district, cus_postcode: "1000", cus_country: "Bangladesh",
    ship_name: user.name, ship_add1: address, ship_city: district, ship_state: district,
    ship_postcode: "1000", ship_country: "Bangladesh",
  });

  if (!response?.GatewayPageURL) {
    await order.updateOne({ status: "failed" });
    console.error("SSLCommerz init failed:", response?.failedreason);
    throw new AppError(502, "Could not start the payment. Try again.");
  }
  return { url: response.GatewayPageURL as string };
}

export function mine(email: string, q: any) {
  const filter: any = { buyerEmail: email };
  if (q.status) filter.status = String(q.status);
  return paginate(Order.find(filter), pageParams(q));
}

export async function byTran(tranId: string, email: string) {
  const order = await Order.findOne({ tranId, buyerEmail: email });
  if (!order) throw new AppError(404, "Order not found");
  return order;
}

const UPDATE_STATUSES = ["confirmed", "dispatched", "delivered", "cancelled"] as const;
type UpdateStatus = (typeof UPDATE_STATUSES)[number];

export async function changeStatus(id: string, status: string, user: any) {
  if (!(UPDATE_STATUSES as readonly string[]).includes(status)) throw new AppError(400, "Invalid status");
  const order = await Order.findById(id);
  if (!order) throw new AppError(404, "Order not found");
  if (user.role !== "admin") {
    const batch = await Batch.findById(order.batchId);
    if (batch?.operatorEmail !== user.email) throw new AppError(403, "Forbidden");
  }
  order.status = status as UpdateStatus;
  await order.save();
  return order;
}