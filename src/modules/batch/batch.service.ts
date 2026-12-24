import { Batch } from "./batch.model.js";
import { Crop } from "../crop/crop.model.js";
import { Order } from "../order/order.model.js";
import { AppError } from "../../utils/AppError.js";
import { pageParams, paginate } from "../../utils/paginate.js";
import { searchRegex } from "../../utils/search.js";

const FIELDS = ["title", "description", "image", "district", "harvestDate",
  "totalKg", "pricePerKg", "minOrderKg", "deliveryCharge"];
const pick = (body: any) =>
  Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

function check(data: any) {
  if (data.harvestDate !== undefined && !(new Date(data.harvestDate) > new Date()))
    throw new AppError(400, "Harvest date must be in the future");
  for (const k of ["totalKg", "pricePerKg", "minOrderKg", "deliveryCharge"])
    if (data[k] !== undefined && !(Number(data[k]) > 0))
      throw new AppError(400, `${k} must be a positive number`);
}

const price = (value: unknown, name: string) => {
  if (value === undefined) return undefined;
  const n = Number(value);
  if (!Number.isFinite(n)) throw new AppError(400, `${name} must be a number`);
  return n;
};

export async function list(q: any) {
  const page = Math.max(1, Math.floor(Number(q.page)) || 1);
  const limit = Math.min(50, Math.max(1, Math.floor(Number(q.limit)) || 9));
  const query: any = { status: "open" };
  if (q.search) {
    const re = searchRegex(q.search);
    query.$or = [{ title: re }, { cropName: re }, { district: re }];
  }
  if (q.category) query.category = String(q.category);
  if (q.district) query.district = String(q.district);
  if (q.available === "true") query.availableKg = { $gt: 0 };

  const min = price(q.minPrice, "minPrice");
  const max = price(q.maxPrice, "maxPrice");
  if (min !== undefined || max !== undefined) {
    const range: any = {};
    if (min !== undefined) range.$gte = min;
    if (max !== undefined) range.$lte = max;
    query.pricePerKg = range;
  }

  const sorts: Record<string, any> = {
    "price-asc": { pricePerKg: 1 }, "price-desc": { pricePerKg: -1 }, "harvest-asc": { harvestDate: 1 },
  };
  const sort = { ...(sorts[String(q.sort)] ?? { createdAt: -1 }), _id: 1 };

  const [batches, total] = await Promise.all([
    Batch.find(query).select("-operatorEmail").sort(sort).skip((page - 1) * limit).limit(limit),
    Batch.countDocuments(query),
  ]);
  return { batches, total, page, totalPages: Math.ceil(total / limit) };
}

export async function getOne(id: string) {
  const batch = await Batch.findById(id).select("-operatorEmail");
  if (!batch) throw new AppError(404, "Batch not found");
  return batch;
}

export function mine(email: string, q: any) {
  return paginate(Batch.find({ operatorEmail: email }), pageParams(q));
}

export async function create(body: any, user: any) {
  const crop = await Crop.findOne({ _id: body.cropId, isActive: true });
  if (!crop) throw new AppError(400, "Choose an active crop");
  const data = pick(body);
  if (!data.harvestDate) throw new AppError(400, "Harvest date is required");
  check(data);
  return Batch.create({
    ...data, availableKg: data.totalKg, status: "open",
    cropId: crop._id, cropName: crop.name, category: crop.category,
    operatorName: user.name, operatorEmail: user.email, farmName: user.farmName,
  });
}

export async function update(id: string, body: any, email: string) {
  const data: any = pick(body);
  check(data);
  const filter: any = { _id: id, operatorEmail: email, status: "open" };
  const set: any = {};
  for (const [k, v] of Object.entries(data))
    set[k] = { $literal: k === "harvestDate" ? new Date(v as string) : v };

  if (data.totalKg !== undefined) {
    const total = Number(data.totalKg);
    const sold = { $subtract: ["$totalKg", "$availableKg"] };
    filter.$expr = { $lte: [sold, total] };
    set.totalKg = { $literal: total };
    set.availableKg = { $subtract: [total, sold] };
  }
  for (const k of ["pricePerKg", "minOrderKg", "deliveryCharge"])
    if (data[k] !== undefined) set[k] = { $literal: Number(data[k]) };

  if (!Object.keys(set).length) throw new AppError(400, "Nothing to update");
  const batch = await Batch.findOneAndUpdate(filter, [{ $set: set }],
    { returnDocument: "after", updatePipeline: true });
  if (!batch) throw new AppError(400, "Only your open batches can be edited, and total kg cannot go below sold kg");
  return batch;
}

export async function remove(id: string, email: string) {
  const batch = await Batch.findOne({ _id: id, operatorEmail: email });
  if (!batch) throw new AppError(404, "Batch not found");
  if (await Order.exists({ batchId: id, status: { $in: ["confirmed", "dispatched", "delivered"] } }))
    throw new AppError(409, "This batch has confirmed orders");
  await batch.deleteOne();
}

type NextStatus = "dispatched" | "delivered" | "cancelled";

export async function changeStatus(id: string, status: string, email: string) {
  const from = { dispatched: "open", cancelled: "open", delivered: "dispatched" } as const;
  if (!Object.hasOwn(from, status)) throw new AppError(400, "Invalid status");
  const next = status as NextStatus;

  const batch = await Batch.findOneAndUpdate(
    { _id: id, operatorEmail: email, status: from[next] },
    { status: next }, { returnDocument: "after" });
  if (!batch) throw new AppError(400, "This status change is not allowed");

  await Order.updateMany(
    { batchId: id, status: next === "delivered" ? "dispatched" : "confirmed" },
    next === "cancelled" ? { status: next, paymentStatus: "refund_pending" } : { status: next });
  return batch;
}
