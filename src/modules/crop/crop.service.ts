import { Crop } from "./crop.model.js";
import { Batch } from "../batch/batch.model.js";
import { AppError } from "../../utils/AppError.js";
import { pageParams, paginate } from "../../utils/paginate.js";
import { searchRegex } from "../../utils/search.js";

export function list(q: any) {
  const filter: any = {};
  if (q.active === "true") filter.isActive = true;
  if (q.search) filter.name = searchRegex(q.search);
  const sort = String(q.sort) === "newest" ? { createdAt: -1 } : { name: 1 };
  return paginate(Crop.find(filter), pageParams(q), sort);
}
export const create = (data: object) => Crop.create(data);

export async function update(id: string, data: object) {
  const crop = await Crop.findByIdAndUpdate(id, data, { returnDocument: "after", runValidators: true });
  if (!crop) throw new AppError(404, "Crop not found");
  return crop;
}

export async function remove(id: string) {
  if (await Batch.exists({ cropId: id }))
    throw new AppError(409, "This crop is used by a batch. Make it inactive instead.");
  if (!(await Crop.findByIdAndDelete(id))) throw new AppError(404, "Crop not found");
}