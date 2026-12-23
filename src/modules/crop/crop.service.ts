import { Crop } from "./crop.model.js";
import { Batch } from "../batch/batch.model.js";
import { AppError } from "../../utils/AppError.js";

export const list = (activeOnly: boolean) =>
  Crop.find(activeOnly ? { isActive: true } : {}).sort({ name: 1 });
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