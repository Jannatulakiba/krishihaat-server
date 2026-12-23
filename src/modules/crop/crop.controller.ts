import type { Request, Response } from "express";
import * as service from "./crop.service.js";

export const list = async (req: Request, res: Response) => {
  res.json(await service.list(req.query.active === "true"));
};
export const create = async (req: Request, res: Response) => {
  res.status(201).json(await service.create(req.body));
};
export const update = async (req: Request, res: Response) => {
  res.json(await service.update(String(req.params.id), req.body));
};
export const remove = async (req: Request, res: Response) => {
  await service.remove(String(req.params.id));
  res.json({ message: "Crop deleted" });
};