import type { Request, Response } from "express";
import * as service from "./operator.service.js";

export const stats = async (req: Request, res: Response) => {
  res.json(await service.stats(req.user.email, req.query.range));
};
export const batchOrders = async (req: Request, res: Response) => {
  res.json(await service.batchOrders(String(req.params.id), req.user.email));
};
